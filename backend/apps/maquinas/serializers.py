from rest_framework import serializers
from .models import Maquina
from apps.condominios.serializers import UbicacionSerializer


class MaquinaListSerializer(serializers.ModelSerializer):
    tipo_display = serializers.CharField(source="get_tipo_display", read_only=True)
    estado_display = serializers.CharField(source="get_estado_display", read_only=True)
    condominio = serializers.CharField(source="ubicacion.condominio.nombre", read_only=True)
    stock_percent = serializers.IntegerField(read_only=True)

    class Meta:
        model = Maquina
        fields = ("id", "tipo", "tipo_display", "modelo", "numero_serie",
                  "estado", "estado_display", "ubicacion", "condominio",
                  "stock_actual", "capacidad_total", "stock_percent",
                  "iot_habilitado", "iot_ultimo_ping", "activo")


class MaquinaDetailSerializer(serializers.ModelSerializer):
    ubicacion = UbicacionSerializer(read_only=True)
    tipo_display = serializers.CharField(source="get_tipo_display", read_only=True)
    estado_display = serializers.CharField(source="get_estado_display", read_only=True)
    stock_percent = serializers.IntegerField(read_only=True)

    class Meta:
        model = Maquina
        fields = "__all__"


class MaquinaEstadoSerializer(serializers.Serializer):
    estado = serializers.ChoiceField(choices=[
        "activa", "en_mantenimiento", "fuera_de_servicio", "pendiente_instalacion",
    ])
