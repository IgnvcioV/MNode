from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404

from .models import SlotMaquina, RegistroInventario
from .serializers import (
    SlotMaquinaSerializer, RegistroInventarioSerializer,
    ReabastecerLoteSerializer,
)
from apps.maquinas.models import Maquina
from apps.productos.models import Producto
from common.permissions import IsAdminOrReadOnly
from common.enums import TipoCambioInventario, FuenteCambio


class SlotMaquinaViewSet(viewsets.ModelViewSet):
    queryset = SlotMaquina.objects.select_related("producto", "maquina").all()
    serializer_class = SlotMaquinaSerializer
    permission_classes = (IsAdminOrReadOnly,)
    filterset_fields = ["maquina", "producto"]


class ReabastecerViewSet(viewsets.ViewSet):
    permission_classes = (IsAdminOrReadOnly,)

    @action(detail=True, methods=["post"], url_path="reabastecer")
    def reabastecer(self, request, pk=None):
        maquina = get_object_or_404(Maquina, pk=pk)
        serializer = ReabastecerLoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        resultados = []
        stock_total = 0
        for item in serializer.validated_data["slots"]:
            slot = get_object_or_404(SlotMaquina, pk=item["slot_id"], maquina=maquina)
            cantidad_anterior = slot.cantidad_actual
            cantidad_nueva = cantidad_anterior + item["cantidad_reabastecida"]
            slot.cantidad_actual = min(cantidad_nueva, slot.capacidad)

            if item.get("producto_id"):
                slot.producto = get_object_or_404(Producto, pk=item["producto_id"])

            slot.save()
            stock_total += slot.cantidad_actual

            RegistroInventario.objects.create(
                maquina=maquina,
                producto=slot.producto,
                slot=slot,
                tipo_cambio=TipoCambioInventario.REABASTECIMIENTO.value,
                cantidad_anterior=cantidad_anterior,
                cantidad_nueva=slot.cantidad_actual,
                diferencia=slot.cantidad_actual - cantidad_anterior,
                usuario=request.user,
                fuente=FuenteCambio.MANUAL.value,
                notas=serializer.validated_data.get("notas", ""),
            )
            resultados.append(SlotMaquinaSerializer(slot).data)

        maquina.stock_actual = stock_total
        maquina.save(update_fields=["stock_actual"])
        return Response(resultados, status=status.HTTP_200_OK)


class RegistroInventarioViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = RegistroInventario.objects.select_related(
        "maquina", "producto", "usuario",
    ).all()
    serializer_class = RegistroInventarioSerializer
    filterset_fields = ["maquina", "producto", "tipo_cambio", "fuente"]
    ordering_fields = ["-timestamp"]
