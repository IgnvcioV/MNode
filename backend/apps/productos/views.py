from rest_framework import viewsets, filters

from .models import Producto
from .serializers import ProductoSerializer
from common.permissions import IsAdminOrReadOnly


class ProductoViewSet(viewsets.ModelViewSet):
    queryset = Producto.objects.all()
    serializer_class = ProductoSerializer
    permission_classes = (IsAdminOrReadOnly,)
    filter_backends = [filters.SearchFilter]
    search_fields = ["nombre", "sku", "codigo_barras", "categoria"]
    filterset_fields = ["categoria", "activo"]
