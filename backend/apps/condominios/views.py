from rest_framework import viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend

from .models import Condominio, Ubicacion
from .serializers import CondominioSerializer, CondominioListSerializer, UbicacionSerializer
from common.permissions import IsAdminOrReadOnly


class CondominioViewSet(viewsets.ModelViewSet):
    queryset = Condominio.objects.all()
    permission_classes = (IsAdminOrReadOnly,)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["activo", "comuna", "ciudad"]
    search_fields = ["nombre", "rut", "direccion"]

    def get_serializer_class(self):
        if self.action == "list":
            return CondominioListSerializer
        return CondominioSerializer


class UbicacionViewSet(viewsets.ModelViewSet):
    queryset = Ubicacion.objects.all()
    serializer_class = UbicacionSerializer
    permission_classes = (IsAdminOrReadOnly,)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["condominio", "nivel_riesgo", "activo", "area"]
    search_fields = ["nombre", "condominio__nombre"]
