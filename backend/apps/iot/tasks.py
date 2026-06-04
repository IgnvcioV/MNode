import json
import logging
from decimal import Decimal
from datetime import timedelta

from celery import shared_task
from django.utils import timezone
from django.db import transaction
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

from .models import DatoIoT
from ..maquinas.models import Maquina
from ..alertas.models import Alerta
from ..inventario.models import SlotMaquina, RegistroInventario
from common.enums import (
    TipoAlerta, SeveridadAlerta, TipoCambioInventario, FuenteCambio,
)

logger = logging.getLogger(__name__)

# ─── Umbrales de alerta ────────────────────────────────────

UMBRALES = {
    "temperatura_max": Decimal("35.0"),
    "temperatura_min": Decimal("2.0"),
    "humedad_max": Decimal("85.0"),
    "stock_bajo_pct": Decimal("25.0"),
    "stock_critico_pct": Decimal("10.0"),
    "puerta_abierta_minutos": 5,
    "sin_ping_horas": 2,
    "vibracion_max": Decimal("10.0"),
}

# ─── Procesar datos IoT ───────────────────────────────────

@shared_task
def procesar_dato_iot(dato_iot_id: int):
    """
    Procesa un DatoIoT: evalúa umbrales, genera alertas,
    actualiza stock si viene en el payload y transmite por WebSocket.
    """
    try:
        dato = DatoIoT.objects.select_related("maquina").get(pk=dato_iot_id)
    except DatoIoT.DoesNotExist:
        logger.error(f"DatoIoT {dato_iot_id} no encontrado")
        return

    maquina = dato.maquina
    alertas_creadas = []

    with transaction.atomic():
        # 1. Evaluar temperatura (solo si no hay alerta activa)
        if dato.temperatura is not None:
            if (dato.temperatura > UMBRALES["temperatura_max"] and
                not Alerta.objects.filter(
                    maquina=maquina, tipo=TipoAlerta.TEMPERATURA_ALTA.value, resuelta=False
                ).exists()):
                alerta = Alerta.objects.create(
                    maquina=maquina,
                    tipo=TipoAlerta.TEMPERATURA_ALTA.value,
                    severidad=SeveridadAlerta.CRITICAL.value,
                    titulo=f"Temperatura alta en {maquina.numero_serie}",
                    descripcion=(
                        f"Temperatura de {dato.temperatura}°C supera el umbral "
                        f"de {UMBRALES['temperatura_max']}°C"
                    ),
                )
                alertas_creadas.append(alerta)
            # Resolver alerta si temperatura volvió a la normalidad
            elif dato.temperatura <= UMBRALES["temperatura_max"]:
                Alerta.objects.filter(
                    maquina=maquina, tipo=TipoAlerta.TEMPERATURA_ALTA.value, resuelta=False
                ).update(resuelta=True, resuelta_en=timezone.now())

        # 2. Evaluar puerta abierta (solo si no hay alerta activa)
        if dato.puerta_abierta and not Alerta.objects.filter(
            maquina=maquina, tipo=TipoAlerta.PUERTA_ABIERTA.value, resuelta=False
        ).exists():
            Alerta.objects.create(
                maquina=maquina,
                tipo=TipoAlerta.PUERTA_ABIERTA.value,
                severidad=SeveridadAlerta.WARNING.value,
                titulo=f"Puerta abierta en {maquina.numero_serie}",
                descripcion="La puerta de la máquina ha sido detectada como abierta",
            )
        elif not dato.puerta_abierta:
            # Resolver alerta si puerta ya está cerrada
            Alerta.objects.filter(
                maquina=maquina, tipo=TipoAlerta.PUERTA_ABIERTA.value, resuelta=False
            ).update(resuelta=True, resuelta_en=timezone.now())

        # 3. Evaluar vibración (solo si no hay alerta activa)
        if (dato.vibracion is not None and dato.vibracion > UMBRALES["vibracion_max"] and
            not Alerta.objects.filter(
                maquina=maquina, tipo=TipoAlerta.VANDALISMO_SOSPECHA.value, resuelta=False
            ).exists()):
            Alerta.objects.create(
                maquina=maquina,
                tipo=TipoAlerta.VANDALISMO_SOSPECHA.value,
                severidad=SeveridadAlerta.WARNING.value,
                titulo=f"Vibración sospechosa en {maquina.numero_serie}",
                descripcion=f"Vibración de {dato.vibracion} detectada (umbral: {UMBRALES['vibracion_max']})",
            )

        # 4. Evaluar códigos de error (solo si no hay alerta activa)
        if (dato.codigos_error and
            not Alerta.objects.filter(
                maquina=maquina, tipo=TipoAlerta.ERROR_IOT.value, resuelta=False
            ).exists()):
            for error in dato.codigos_error[:3]:
                Alerta.objects.create(
                    maquina=maquina,
                    tipo=TipoAlerta.ERROR_IOT.value,
                    severidad=SeveridadAlerta.WARNING.value,
                    titulo=f"Error IoT en {maquina.numero_serie}",
                    descripcion=f"Código de error: {error}",
                )

        # 5. Actualizar stock desde IoT (si viene en el payload)
        if dato.stock_slots:
            actualizar_stock_desde_iot(maquina, dato)

        # 6. Actualizar último ping de la máquina
        maquina.iot_ultimo_ping = dato.recibido_en
        maquina.save(update_fields=["iot_ultimo_ping"])

        # 7. Marcar como procesado
        dato.procesado = True
        dato.save(update_fields=["procesado"])

    # 8. Broadcast por WebSocket
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f"iot_{maquina.id}",
        {
            "type": "iot_telemetry",
            "data": {
                "maquina_id": maquina.id,
                "maquina_serie": maquina.numero_serie,
                "temperatura": float(dato.temperatura) if dato.temperatura else None,
                "humedad": float(dato.humedad) if dato.humedad else None,
                "puerta_abierta": dato.puerta_abierta,
                "senal_wifi": dato.senal_wifi,
                "bateria_respaldo": dato.bateria_respaldo,
                "recibido_en": dato.recibido_en.isoformat(),
                "alertas": [
                    {"id": a.id, "titulo": a.titulo, "severidad": a.severidad}
                    for a in alertas_creadas
                ],
            },
        },
    )

    return f"Dato IoT {dato_iot_id} procesado. Alertas: {len(alertas_creadas)}"


def actualizar_stock_desde_iot(maquina: Maquina, dato: DatoIoT):
    """Actualiza el stock de los slots desde los datos IoT."""
    if not dato.stock_slots or not isinstance(dato.stock_slots, dict):
        return

    stock_total = 0
    for slot_num, cantidad in dato.stock_slots.items():
        try:
            slot = SlotMaquina.objects.get(maquina=maquina, numero_slot=int(slot_num))
            cantidad_anterior = slot.cantidad_actual
            slot.cantidad_actual = int(cantidad)
            slot.save(update_fields=["cantidad_actual"])
            stock_total += slot.cantidad_actual

            if cantidad_anterior != slot.cantidad_actual:
                RegistroInventario.objects.create(
                    maquina=maquina,
                    slot=slot,
                    tipo_cambio=TipoCambioInventario.VENTA.value,
                    cantidad_anterior=cantidad_anterior,
                    cantidad_nueva=slot.cantidad_actual,
                    diferencia=slot.cantidad_actual - cantidad_anterior,
                    fuente=FuenteCambio.IOT.value,
                    notas="Actualización automática IoT",
                )
        except SlotMaquina.DoesNotExist:
            continue

    maquina.stock_actual = stock_total
    maquina.save(update_fields=["stock_actual"])


# ─── Verificar máquinas desconectadas ─────────────────────

@shared_task
def verificar_maquinas_desconectadas():
    """Genera alertas para máquinas IoT que no han reportado en X horas."""
    limite = timezone.now() - timedelta(hours=UMBRALES["sin_ping_horas"])
    desconectadas = Maquina.objects.filter(
        iot_habilitado=True,
        activo=True,
        iot_ultimo_ping__lt=limite,
    )

    for maquina in desconectadas:
        # Solo crear alerta si no hay una activa del mismo tipo
        if not Alerta.objects.filter(
            maquina=maquina,
            tipo=TipoAlerta.MAQUINA_DESCONECTADA.value,
            resuelta=False,
        ).exists():
            Alerta.objects.create(
                maquina=maquina,
                tipo=TipoAlerta.MAQUINA_DESCONECTADA.value,
                severidad=SeveridadAlerta.CRITICAL.value,
                titulo=f"Máquina desconectada: {maquina.numero_serie}",
                descripcion=(
                    f"Sin reporte desde {maquina.iot_ultimo_ping.strftime('%d/%m/%Y %H:%M') if maquina.iot_ultimo_ping else 'nunca'}. "
                    f"Último ping hace más de {UMBRALES['sin_ping_horas']}h"
                ),
            )

    return f"Verificadas {desconectadas.count()} máquinas desconectadas"


# ─── Evaluar stock bajo ────────────────────────────────────

@shared_task
def evaluar_stock_bajo():
    """Evalúa el stock de todas las máquinas y genera alertas si es necesario."""
    maquinas = Maquina.objects.filter(activo=True)
    for maquina in maquinas:
        if maquina.capacidad_total == 0:
            continue
        pct = (maquina.stock_actual / maquina.capacidad_total) * 100

        if pct < UMBRALES["stock_critico_pct"]:
            if not Alerta.objects.filter(
                maquina=maquina,
                tipo=TipoAlerta.STOCK_CRITICO.value,
                resuelta=False,
            ).exists():
                Alerta.objects.create(
                    maquina=maquina,
                    tipo=TipoAlerta.STOCK_CRITICO.value,
                    severidad=SeveridadAlerta.CRITICAL.value,
                    titulo=f"Stock crítico: {maquina.numero_serie}",
                    descripcion=f"Solo {maquina.stock_actual}/{maquina.capacidad_total} unidades ({pct:.0f}%)",
                )
        elif pct < UMBRALES["stock_bajo_pct"]:
            if not Alerta.objects.filter(
                maquina=maquina,
                tipo=TipoAlerta.STOCK_BAJO.value,
                resuelta=False,
            ).exists():
                Alerta.objects.create(
                    maquina=maquina,
                    tipo=TipoAlerta.STOCK_BAJO.value,
                    severidad=SeveridadAlerta.INFO.value,
                    titulo=f"Stock bajo: {maquina.numero_serie}",
                    descripcion=f"{maquina.stock_actual}/{maquina.capacidad_total} unidades ({pct:.0f}%)",
                )

    return "Evaluación de stock completada"
