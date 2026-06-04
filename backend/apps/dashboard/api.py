from datetime import timedelta
from django.utils import timezone
from django.db import models
from django.db.models import Count, Sum, Q
from ninja import Router
from ninja import Schema

from apps.maquinas.models import Maquina
from apps.mantenimiento.models import Mantenimiento
from apps.alertas.models import Alerta
from common.enums import EstadoMaquina, EstadoMantenimiento

router = Router()


class ResumenSchema(Schema):
    total_maquinas: int
    maquinas_activas: int
    maquinas_en_mantenimiento: int
    maquinas_fuera_de_servicio: int
    maquinas_con_iot: int
    alertas_activas: int
    alertas_criticas: int
    mantenimientos_pendientes: int
    stock_promedio: float
    maquinas_stock_bajo: int


class ResumenPorCondominioSchema(Schema):
    condominio_id: int
    condominio_nombre: str
    total_maquinas: int
    activas: int
    alertas_activas: int


@router.get("/resumen/", response=ResumenSchema)
def resumen(request):
    total = Maquina.objects.filter(activo=True).count()
    activas = Maquina.objects.filter(estado=EstadoMaquina.ACTIVA.value).count()
    en_mto = Maquina.objects.filter(estado=EstadoMaquina.EN_MANTENIMIENTO.value).count()
    fuera_serv = Maquina.objects.filter(estado=EstadoMaquina.FUERA_DE_SERVICIO.value).count()
    con_iot = Maquina.objects.filter(iot_habilitado=True).count()

    alertas_activas = Alerta.objects.filter(resuelta=False).count()
    alertas_criticas = Alerta.objects.filter(resuelta=False, severidad="critical").count()

    mto_pendientes = Mantenimiento.objects.filter(
        estado__in=[EstadoMantenimiento.PROGRAMADO.value, EstadoMantenimiento.EN_PROGRESO.value],
    ).count()

    stock_promedio = 0.0
    stock_bajo = 0
    if total > 0:
        maquinas = Maquina.objects.filter(activo=True)
        stock_total = sum(m.stock_actual for m in maquinas)
        capacidad_total = sum(m.capacidad_total for m in maquinas)
        stock_promedio = round((stock_total / capacidad_total * 100), 1) if capacidad_total else 0
        stock_bajo = maquinas.filter(
            stock_actual__lte=models.F("capacidad_total") * 0.25,
        ).count()

    return {
        "total_maquinas": total,
        "maquinas_activas": activas,
        "maquinas_en_mantenimiento": en_mto,
        "maquinas_fuera_de_servicio": fuera_serv,
        "maquinas_con_iot": con_iot,
        "alertas_activas": alertas_activas,
        "alertas_criticas": alertas_criticas,
        "mantenimientos_pendientes": mto_pendientes,
        "stock_promedio": stock_promedio,
        "maquinas_stock_bajo": stock_bajo,
    }


@router.get("/por-condominio/{condominio_id}/", response=ResumenPorCondominioSchema)
def por_condominio(request, condominio_id: int):
    from apps.condominios.models import Condominio
    condominio = Condominio.objects.get(pk=condominio_id)

    maquinas = Maquina.objects.filter(
        ubicacion__condominio=condominio, activo=True,
    )
    total = maquinas.count()
    activas = maquinas.filter(estado=EstadoMaquina.ACTIVA.value).count()
    alertas = Alerta.objects.filter(
        maquina__in=maquinas, resuelta=False,
    ).count()

    return {
        "condominio_id": condominio.id,
        "condominio_nombre": condominio.nombre,
        "total_maquinas": total,
        "activas": activas,
        "alertas_activas": alertas,
    }


@router.get("/alertas-recientes/")
def alertas_recientes(request):
    limite = request.query_params.get("limite", 10)
    alertas = Alerta.objects.filter(
        resuelta=False,
    ).select_related("maquina").order_by("-created_at")[:int(limite)]
    return [{
        "id": a.id,
        "titulo": a.titulo,
        "severidad": a.severidad,
        "tipo": a.tipo,
        "maquina": a.maquina.numero_serie,
        "fecha": a.created_at.isoformat(),
    } for a in alertas]
