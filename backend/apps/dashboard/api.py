from datetime import timedelta, datetime
from django.utils import timezone
from django.db import models
from django.db.models import Count, Sum, Q, F
from django.db.models.functions import Abs
from ninja import Router
from ninja import Schema

from apps.maquinas.models import Maquina
from apps.mantenimiento.models import Mantenimiento
from apps.alertas.models import Alerta
from apps.inventario.models import RegistroInventario, SlotMaquina
from apps.productos.models import Producto
from common.enums import EstadoMaquina, EstadoMantenimiento, TipoCambioInventario

router = Router()


# ── Schemas ──────────────────────────────────────────────────────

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


class VentaDiariaSchema(Schema):
    fecha: str
    ventas: int
    ingresos: float


class TopProductoSchema(Schema):
    id: int
    nombre: str
    categoria: str
    unidades_vendidas: int
    ingresos: float


class StockCategoriaSchema(Schema):
    categoria: str
    stock_actual: int
    capacidad_total: int
    porcentaje: float


class DistribucionAlertasSchema(Schema):
    tipo: str
    cantidad: int
    severidad: str


class MetricasMantenimientoSchema(Schema):
    total_completados: int
    costo_total: float
    duracion_promedio: float
    por_tipo: list


class TendenciaSchema(Schema):
    fecha: str
    valor: float


class ActividadRecienteSchema(Schema):
    id: int
    tipo: str
    titulo: str
    maquina: str
    fecha: str
    severidad: str | None


# ── Resumen general ──────────────────────────────────────────────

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


# ── Por condominio ───────────────────────────────────────────────

@router.get("/por-condominio/{condominio_id}/", response=ResumenPorCondominioSchema)
def por_condominio(request, condominio_id: int):
    from apps.condominios.models import Condominio
    condominio = Condominio.objects.get(pk=condominio_id)
    maquinas = Maquina.objects.filter(ubicacion__condominio=condominio, activo=True)
    total = maquinas.count()
    activas = maquinas.filter(estado=EstadoMaquina.ACTIVA.value).count()
    alertas = Alerta.objects.filter(maquina__in=maquinas, resuelta=False).count()
    return {
        "condominio_id": condominio.id,
        "condominio_nombre": condominio.nombre,
        "total_maquinas": total,
        "activas": activas,
        "alertas_activas": alertas,
    }


# ── Alertas recientes ────────────────────────────────────────────

@router.get("/alertas-recientes/")
def alertas_recientes(request):
    limite = request.GET.get("limite", 10)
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


# ── Ventas por día (últimos 30 días) ────────────────────────────

@router.get("/ventas-por-dia/", response=list[VentaDiariaSchema])
def ventas_por_dia(request):
    dias = int(request.GET.get("dias", 30))
    hoy = timezone.now().date()
    inicio = hoy - timedelta(days=dias)

    registros = RegistroInventario.objects.filter(
        tipo_cambio=TipoCambioInventario.VENTA.value,
        timestamp__date__gte=inicio,
    ).values("timestamp__date").annotate(
        ventas=Count("id"),
        ingresos=Sum(F("producto__precio_venta") * Abs(F("diferencia"))),
    ).order_by("timestamp__date")

    mapa = {r["timestamp__date"].isoformat(): r for r in registros}
    resultado = []
    for i in range(dias + 1):
        fecha = (inicio + timedelta(days=i)).isoformat()
        registro = mapa.get(fecha)
        resultado.append({
            "fecha": fecha,
            "ventas": registro["ventas"] if registro else 0,
            "ingresos": float(registro["ingresos"] or 0) if registro else 0,
        })
    return resultado


# ── Top productos más vendidos ───────────────────────────────────

@router.get("/top-productos/", response=list[TopProductoSchema])
def top_productos(request):
    limite = int(request.GET.get("limite", 10))

    ventas = RegistroInventario.objects.filter(
        tipo_cambio=TipoCambioInventario.VENTA.value,
        producto__isnull=False,
    ).values(
        "producto__id", "producto__nombre", "producto__categoria",
    ).annotate(
        unidades_vendidas=Sum("diferencia", filter=Q(diferencia__lt=0)),
        ingresos=Sum(F("producto__precio_venta") * Abs(F("diferencia"))),
    ).order_by("unidades_vendidas")[:limite]

    return [{
        "id": v["producto__id"],
        "nombre": v["producto__nombre"],
        "categoria": v["producto__categoria"],
        "unidades_vendidas": abs(v["unidades_vendidas"] or 0),
        "ingresos": float(v["ingresos"] or 0),
    } for v in ventas]


# ── Stock por categoría ──────────────────────────────────────────

@router.get("/stock-por-categoria/", response=list[StockCategoriaSchema])
def stock_por_categoria(request):
    slots = SlotMaquina.objects.filter(
        maquina__activo=True,
        producto__isnull=False,
    ).values(
        "producto__categoria",
    ).annotate(
        stock_actual=Sum("cantidad_actual"),
        capacidad_total=Sum("capacidad"),
    ).order_by("producto__categoria")

    return [{
        "categoria": s["producto__categoria"] or "sin_categoria",
        "stock_actual": s["stock_actual"] or 0,
        "capacidad_total": s["capacidad_total"] or 0,
        "porcentaje": round(
            (s["stock_actual"] / s["capacidad_total"] * 100)
            if s["capacidad_total"] else 0, 1
        ),
    } for s in slots]


# ── Distribución de alertas ─────────────────────────────────────

@router.get("/distribucion-alertas/", response=list[DistribucionAlertasSchema])
def distribucion_alertas(request):
    alertas = Alerta.objects.filter(
        resuelta=False,
    ).values("tipo", "severidad").annotate(
        cantidad=Count("id"),
    ).order_by("-cantidad")

    return [{
        "tipo": a["tipo"],
        "cantidad": a["cantidad"],
        "severidad": a["severidad"],
    } for a in alertas]


# ── Métricas de mantenimiento ────────────────────────────────────

@router.get("/metricas-mantenimiento/", response=MetricasMantenimientoSchema)
def metricas_mantenimiento(request):
    completados = Mantenimiento.objects.filter(
        estado="completado",
        fecha_completado__isnull=False,
        fecha_inicio__isnull=False,
    )

    costo_total = completados.aggregate(
        total=Sum(F("costo_repuestos") + F("costo_mano_obra"))
    )["total"] or 0

    duraciones = list(completados.values_list(
        "fecha_completado", "fecha_inicio"
    ))
    duraciones_validas = [(fc, fi) for fc, fi in duraciones if fc and fi]
    promedio = 0.0
    if duraciones_validas:
        total_minutos = sum(
            abs((fc - fi).total_seconds()) / 60
            for fc, fi in duraciones_validas
        )
        promedio = round(total_minutos / len(duraciones_validas), 1)

    por_tipo_raw = list(completados.values("tipo").annotate(
        cantidad=Count("id"),
        costo_total=Sum(F("costo_repuestos") + F("costo_mano_obra")),
    ).order_by("-cantidad"))
    por_tipo = [{
        "tipo": p["tipo"],
        "cantidad": p["cantidad"],
        "costo_total": float(p["costo_total"] or 0),
    } for p in por_tipo_raw]

    return {
        "total_completados": completados.count(),
        "costo_total": float(costo_total),
        "duracion_promedio": promedio,
        "por_tipo": por_tipo,
    }


# ── Tendencia de inventario (últimos 14 días) ────────────────────

@router.get("/tendencia-inventario/", response=list[TendenciaSchema])
def tendencia_inventario(request):
    dias = int(request.GET.get("dias", 14))
    hoy = timezone.now().date()
    inicio = hoy - timedelta(days=dias)

    cambios = RegistroInventario.objects.filter(
        timestamp__date__gte=inicio,
    ).values("timestamp__date").annotate(
        entradas=Sum("diferencia", filter=Q(diferencia__gt=0)),
        salidas=Sum("diferencia", filter=Q(diferencia__lt=0)),
    ).order_by("timestamp__date")

    mapa = {c["timestamp__date"].isoformat(): c for c in cambios}

    resultado = []
    for i in range(dias + 1):
        fecha = (inicio + timedelta(days=i)).isoformat()
        cambio = mapa.get(fecha)
        resultado.append({
            "fecha": fecha,
            "valor": abs(cambio["salidas"] or 0) if cambio else 0,
        })
    return resultado


# ── Actividad reciente ───────────────────────────────────────────

@router.get("/actividad-reciente/", response=list[ActividadRecienteSchema])
def actividad_reciente(request):
    limite = int(request.GET.get("limite", 15))

    ultimas_ventas = list(RegistroInventario.objects.filter(
        tipo_cambio=TipoCambioInventario.VENTA.value,
    ).select_related("maquina").order_by("-timestamp")[:limite // 2])

    ultimas_alertas = list(Alerta.objects.select_related(
        "maquina"
    ).order_by("-created_at")[:limite // 2])

    actividad = []
    for v in ultimas_ventas:
        actividad.append({
            "id": v.id,
            "tipo": "venta",
            "titulo": f"Venta: {v.producto.nombre if v.producto else 'N/A'}",
            "maquina": v.maquina.numero_serie,
            "fecha": v.timestamp.isoformat(),
            "severidad": None,
        })
    for a in ultimas_alertas:
        actividad.append({
            "id": a.id,
            "tipo": "alerta",
            "titulo": a.titulo,
            "maquina": a.maquina.numero_serie,
            "fecha": a.created_at.isoformat(),
            "severidad": a.severidad,
        })

    actividad.sort(key=lambda x: x["fecha"], reverse=True)
    return actividad[:limite]
