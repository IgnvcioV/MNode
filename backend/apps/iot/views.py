from rest_framework import viewsets, status, parsers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import DatoIoT
from .serializers import DatoIoTReadSerializer, DatoIoTWriteSerializer
from .tasks import procesar_dato_iot
from apps.maquinas.models import Maquina


class DatoIoTViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = DatoIoT.objects.select_related("maquina").all()
    serializer_class = DatoIoTReadSerializer
    filterset_fields = ["maquina", "procesado"]
    ordering_fields = ["-recibido_en"]

    @action(detail=True, methods=["get"], url_path="telemetria")
    def telemetria(self, request, pk=None):
        maquina = get_object_or_404(Maquina, pk=pk)
        ultimo = maquina.datos_iot.first()
        if not ultimo:
            return Response({"message": "Sin datos IoT"}, status=status.HTTP_404_NOT_FOUND)
        return Response(DatoIoTReadSerializer(ultimo).data)

    @action(detail=True, methods=["get"], url_path="historico")
    def historico(self, request, pk=None):
        maquina = get_object_or_404(Maquina, pk=pk)
        dias = request.query_params.get("dias", 7)
        datos = maquina.datos_iot.filter(
            recibido_en__gte=timezone.now() - timezone.timedelta(days=int(dias)),
        )[:100]
        return Response({
            "maquina": maquina.numero_serie,
            "datos": DatoIoTReadSerializer(datos, many=True).data,
        })


class IoTReceiveViewSet(viewsets.ViewSet):
    """Endpoint público para recibir datos de máquinas IoT via HTTP."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def create(self, request):
        """Recibe telemetría de una máquina IoT autenticada por API Key."""
        # Validar API Key
        api_key = request.headers.get("X-IoT-Key", "")
        identificador = request.data.get("identificador", "")

        if not api_key or not identificador:
            return Response(
                {"error": "X-IoT-Key header e identificador requeridos"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            maquina = Maquina.objects.get(
                iot_identificador=identificador,
                iot_habilitado=True,
            )
        except Maquina.DoesNotExist:
            return Response(
                {"error": "Máquina no encontrada"},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Verificar API Key (en producción usar algo más seguro)
        if maquina.iot_identificador != api_key:
            return Response(
                {"error": "API Key inválida"},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = DatoIoTWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        dato = serializer.save(
            maquina=maquina,
            recibido_en=timezone.now(),
        )

        # Encolar procesamiento
        procesar_dato_iot.delay(dato.id)

        return Response(
            DatoIoTReadSerializer(dato).data,
            status=status.HTTP_201_CREATED,
        )
