from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from .models import Maquina
from .serializers import MaquinaListSerializer, MaquinaDetailSerializer, MaquinaEstadoSerializer
from common.permissions import IsAdminOrReadOnly


class MaquinaViewSet(viewsets.ModelViewSet):
    queryset = Maquina.objects.select_related("ubicacion__condominio").all()
    permission_classes = (IsAdminOrReadOnly,)
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ["estado", "tipo", "activo", "iot_habilitado", "ubicacion", "ubicacion__condominio"]

    def get_serializer_class(self):
        if self.action == "list":
            return MaquinaListSerializer
        return MaquinaDetailSerializer

    @action(detail=True, methods=["patch"])
    def estado(self, request, pk=None):
        maquina = self.get_object()
        serializer = MaquinaEstadoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        maquina.estado = serializer.validated_data["estado"]
        maquina.save(update_fields=["estado"])
        return Response(MaquinaDetailSerializer(maquina).data)

    @action(detail=True)
    def dashboard(self, request, pk=None):
        maquina = self.get_object()
        slots = maquina.slots.select_related("producto").all()
        mantenimientos = maquina.mantenimientos.all()[:5]
        alertas = maquina.alertas.filter(resuelta=False)[:5]
        ultimo_iot = maquina.datos_iot.first()
        return Response({
            "maquina": MaquinaDetailSerializer(maquina).data,
            "slots": [{
                "numero": s.numero_slot,
                "producto": s.producto.nombre if s.producto else None,
                "cantidad": s.cantidad_actual,
                "capacidad": s.capacidad,
                "porcentaje": int((s.cantidad_actual / s.capacidad) * 100) if s.capacidad else 0,
            } for s in slots],
            "mantenimientos": [{
                "id": m.id, "titulo": m.titulo, "tipo": m.tipo,
                "estado": m.estado, "fecha": m.fecha_programada,
            } for m in mantenimientos],
            "alertas_activas": [{
                "id": a.id, "titulo": a.titulo, "severidad": a.severidad,
            } for a in alertas],
            "ultimo_iot": {
                "temperatura": float(ultimo_iot.temperatura) if ultimo_iot and ultimo_iot.temperatura else None,
                "recibido_en": ultimo_iot.recibido_en.isoformat() if ultimo_iot else None,
            } if ultimo_iot else None,
        })
