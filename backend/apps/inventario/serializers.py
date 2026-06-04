from rest_framework import serializers
from .models import SlotMaquina, RegistroInventario
from apps.productos.serializers import ProductoSerializer


class SlotMaquinaSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source="producto.nombre", read_only=True)
    porcentaje = serializers.SerializerMethodField()

    class Meta:
        model = SlotMaquina
        fields = "__all__"

    def get_porcentaje(self, obj):
        if obj.capacidad:
            return int((obj.cantidad_actual / obj.capacidad) * 100)
        return 0


class ReabastecerSerializer(serializers.Serializer):
    slot_id = serializers.IntegerField()
    producto_id = serializers.IntegerField(required=False)
    cantidad_reabastecida = serializers.IntegerField(min_value=0)
    notas = serializers.CharField(required=False, allow_blank=True)


class ReabastecerLoteSerializer(serializers.Serializer):
    slots = serializers.ListField(child=ReabastecerSerializer())
    notas = serializers.CharField(required=False, allow_blank=True)


class RegistroInventarioSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source="producto.nombre", read_only=True)
    usuario_nombre = serializers.CharField(source="usuario.get_full_name", read_only=True)
    tipo_cambio_display = serializers.CharField(source="get_tipo_cambio_display", read_only=True)

    class Meta:
        model = RegistroInventario
        fields = "__all__"
