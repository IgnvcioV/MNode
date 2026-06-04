from django.utils import timezone
from ninja import Router

from .models import Alerta

router = Router()


@router.get("/")
def listar_alertas(request, resuelta: bool = False, severidad: str = None):
    query = Alerta.objects.filter(resuelta=resuelta).select_related("maquina")
    if severidad:
        query = query.filter(severidad=severidad)
    return [{
        "id": a.id,
        "titulo": a.titulo,
        "severidad": a.severidad,
        "tipo": a.tipo,
        "maquina": a.maquina.numero_serie,
        "maquina_id": a.maquina_id,
        "leida": a.leida,
        "fecha": a.created_at.isoformat(),
    } for a in query.order_by("-created_at")[:50]]


@router.patch("/{alerta_id}/leida/")
def marcar_leida(request, alerta_id: int):
    alerta = Alerta.objects.get(pk=alerta_id)
    alerta.leida = True
    alerta.save(update_fields=["leida"])
    return {"ok": True}


@router.patch("/{alerta_id}/resolver/")
def resolver_alerta(request, alerta_id: int):
    alerta = Alerta.objects.get(pk=alerta_id)
    alerta.resuelta = True
    alerta.resuelta_por = request.user
    alerta.resuelta_en = timezone.now()
    alerta.save()
    return {"ok": True}
