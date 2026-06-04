from celery import shared_task
from django.utils import timezone
from django.template.loader import render_to_string
from datetime import timedelta

from .models import Mantenimiento, MantenimientoProgramado
from apps.alertas.models import Alerta
from common.enums import (
    EstadoMantenimiento, TipoAlerta, SeveridadAlerta,
)


@shared_task
def verificar_mantenimientos_proximos():
    """Verifica mantenimientos programados para las próximas 24h y crea alertas."""
    ahora = timezone.now()
    manana = ahora + timedelta(days=1)

    proximos = Mantenimiento.objects.filter(
        estado=EstadoMantenimiento.PROGRAMADO.value,
        fecha_programada__gte=ahora,
        fecha_programada__lte=manana,
        alerta_generada=False,
    ).select_related("maquina", "asignado_a")

    for manto in proximos:
        Alerta.objects.create(
            maquina=manto.maquina,
            tipo=TipoAlerta.MANTENIMIENTO_ATRASADO.value,
            severidad=SeveridadAlerta.INFO.value,
            titulo=f"Mantenimiento próximo: {manto.titulo}",
            descripcion=(
                f"Mantenimiento {manto.get_tipo_display()} programado "
                f"para {manto.fecha_programada.strftime('%d/%m/%Y %H:%M')} "
                f"- {manto.maquina.numero_serie}"
            ),
        )
        manto.alerta_generada = True
        manto.save(update_fields=["alerta_generada"])

    return f"Alertas generadas para {proximos.count()} mantenimientos"


@shared_task
def verificar_mantenimientos_atrasados():
    """Crea alertas para mantenimientos que no se iniciaron en su fecha."""
    ahora = timezone.now()

    atrasados = Mantenimiento.objects.filter(
        estado=EstadoMantenimiento.PROGRAMADO.value,
        fecha_programada__lt=ahora - timedelta(hours=2),
    ).select_related("maquina")

    for manto in atrasados:
        horas_atraso = int((ahora - manto.fecha_programada).total_seconds() / 3600)
        Alerta.objects.create(
            maquina=manto.maquina,
            tipo=TipoAlerta.MANTENIMIENTO_ATRASADO.value,
            severidad=SeveridadAlerta.WARNING.value,
            titulo=f"Mantenimiento atrasado: {manto.titulo}",
            descripcion=(
                f"Mantenimiento {manto.get_tipo_display()} atrasado por "
                f"{horas_atraso}h - {manto.maquina.numero_serie}"
            ),
        )

    return f"Alertas generadas para {atrasados.count()} mantenimientos atrasados"


@shared_task
def generar_mantenimientos_recurrentes():
    """Genera instancias de mantenimiento desde programas activos."""
    ahora = timezone.now()
    programas = MantenimientoProgramado.objects.filter(activo=True).select_related("maquina")

    generados = 0
    for programa in programas:
        # Verificar si toca generar según frecuencia
        debe_generar = False
        if programa.ultima_generacion is None:
            debe_generar = True
        else:
            dias_map = {
                "diario": 1, "semanal": 7, "quincenal": 15,
                "mensual": 30, "bimestral": 60, "trimestral": 90,
                "semestral": 180, "anual": 365,
            }
            dias = dias_map.get(programa.frecuencia, 30)
            if (ahora - programa.ultima_generacion).days >= dias:
                debe_generar = True

        if debe_generar:
            # Buscar si ya existe una instancia programada para evitar duplicados
            ya_existe = Mantenimiento.objects.filter(
                programa_origen=programa,
                estado=EstadoMantenimiento.PROGRAMADO.value,
                fecha_programada__gte=ahora,
            ).exists()

            if not ya_existe:
                Mantenimiento.objects.create(
                    maquina=programa.maquina,
                    tipo=programa.tipo,
                    titulo=programa.titulo,
                    descripcion=programa.descripcion,
                    fecha_programada=ahora + timedelta(days=1),
                    asignado_a=programa.asignado_a,
                    duracion_estimada=programa.duracion_estimada,
                    programa_origen=programa,
                )
                programa.ultima_generacion = ahora
                programa.save(update_fields=["ultima_generacion"])
                generados += 1

    return f"Generados {generados} mantenimientos recurrentes"
