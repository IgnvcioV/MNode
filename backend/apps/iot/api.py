from datetime import timedelta
from django.utils import timezone
from django.db.models import Avg, Max, Min, Count, Q
from ninja import Router

from .models import DatoIoT
from ..maquinas.models import Maquina
from ..alertas.models import Alerta
from common.enums import EstadoMaquina

router = Router()


@router.get("/resumen/")
def resumen_iot(request):
    """Resumen global del estado IoT."""
    ahora = timezone.now()
    hace_2h = ahora - timedelta(hours=2)

    maquinas_iot = Maquina.objects.filter(iot_habilitado=True, activo=True)
    total_iot = maquinas_iot.count()
    conectadas = maquinas_iot.filter(iot_ultimo_ping__gte=hace_2h).count()
    desconectadas = total_iot - conectadas

    # Promedio de temperatura de las que reportaron recientemente
    temps = DatoIoT.objects.filter(
        recibido_en__gte=hace_2h,
        temperatura__isnull=False,
    ).aggregate(
        temp_promedio=Avg("temperatura"),
        temp_max=Max("temperatura"),
        temp_min=Min("temperatura"),
    )

    alertas_hoy = Alerta.objects.filter(
        created_at__gte=ahora - timedelta(days=1),
        resuelta=False,
    ).count()

    return {
        "total_maquinas_iot": total_iot,
        "conectadas": conectadas,
        "desconectadas": desconectadas,
        "porcentaje_conectividad": round((conectadas / total_iot * 100), 1) if total_iot else 0,
        "temperatura_promedio": round(float(temps["temp_promedio"] or 0), 1),
        "temperatura_max": round(float(temps["temp_max"] or 0), 1),
        "temperatura_min": round(float(temps["temp_min"] or 0), 1),
        "alertas_activas_24h": alertas_hoy,
    }


@router.get("/maquinas/")
def maquinas_iot(request):
    """Lista de máquinas IoT con su último estado."""
    maquinas = Maquina.objects.filter(
        iot_habilitado=True,
        activo=True,
    ).select_related("ubicacion__condominio")

    resultado = []
    for m in maquinas:
        ultimo = m.datos_iot.first()
        tiene_alerta = Alerta.objects.filter(
            maquina=m, resuelta=False,
        ).exists()

        resultado.append({
            "id": m.id,
            "numero_serie": m.numero_serie,
            "tipo": m.get_tipo_display(),
            "estado": m.get_estado_display(),
            "condominio": m.ubicacion.condominio.nombre if m.ubicacion else None,
            "conectada": (
                m.iot_ultimo_ping and
                m.iot_ultimo_ping >= timezone.now() - timedelta(hours=2)
            ),
            "ultimo_ping": m.iot_ultimo_ping.isoformat() if m.iot_ultimo_ping else None,
            "ultimo_dato": {
                "temperatura": float(ultimo.temperatura) if ultimo and ultimo.temperatura else None,
                "humedad": float(ultimo.humedad) if ultimo and ultimo.humedad else None,
                "puerta_abierta": ultimo.puerta_abierta if ultimo else None,
                "senal_wifi": ultimo.senal_wifi if ultimo else None,
                "bateria_respaldo": ultimo.bateria_respaldo if ultimo else None,
                "recibido_en": ultimo.recibido_en.isoformat() if ultimo else None,
                "codigos_error": ultimo.codigos_error if ultimo else [],
            } if ultimo else None,
            "alertas_activas": tiene_alerta,
        })

    return resultado


@router.get("/historico/{maquina_id}/")
def historico_iot(request, maquina_id: int, horas: int = 24):
    """Histórico de telemetría para una máquina en las últimas N horas."""
    desde = timezone.now() - timedelta(hours=horas)
    datos = DatoIoT.objects.filter(
        maquina_id=maquina_id,
        recibido_en__gte=desde,
    ).order_by("recibido_en")

    puntos = []
    for d in datos:
        puntos.append({
            "timestamp": d.recibido_en.isoformat(),
            "temperatura": float(d.temperatura) if d.temperatura else None,
            "humedad": float(d.humedad) if d.humedad else None,
            "senal_wifi": d.senal_wifi,
            "bateria_respaldo": d.bateria_respaldo,
        })

    return {
        "maquina_id": maquina_id,
        "horas": horas,
        "puntos": puntos,
        "total_puntos": len(puntos),
    }
