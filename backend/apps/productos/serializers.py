from rest_framework import serializers
from .models import Producto


class ProductoSerializer(serializers.ModelSerializer):
    categoria_display = serializers.CharField(source="get_categoria_display", read_only=True)

    class Meta:
        model = Producto
        fields = "__all__"
