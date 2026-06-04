from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone

from .models import Alerta
from .serializers import AlertaSerializer
from common.permissions import IsAdminOrReadOnly


class AlertaViewSet(viewsets.ModelViewSet):
    queryset = Alerta.objects.select_related("maquina").all()
    serializer_class = AlertaSerializer
    permission_classes = (IsAdminOrReadOnly,)
    filterset_fields = ["tipo", "severidad", "leida", "resuelta", "maquina"]

    @action(detail=True, methods=["patch"])
    def marcar_leida(self, request, pk=None):
        alerta = self.get_object()
        alerta.leida = True
        alerta.save(update_fields=["leida"])
        return Response(AlertaSerializer(alerta).data)

    @action(detail=True, methods=["patch"])
    def resolver(self, request, pk=None):
        alerta = self.get_object()
        alerta.resuelta = True
        alerta.resuelta_por = request.user
        alerta.resuelta_en = timezone.now()
        alerta.save()
        return Response(AlertaSerializer(alerta).data)

    @action(detail=False)
    def activas(self, request):
        activas = self.get_queryset().filter(resuelta=False)
        return Response(AlertaSerializer(activas, many=True).data)
