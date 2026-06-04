from rest_framework import serializers
from .models import DatoIoT


class DatoIoTWriteSerializer(serializers.ModelSerializer):
    """Serializer para recibir datos de máquinas IoT (público, con API Key)."""

    class Meta:
        model = DatoIoT
        fields = "__all__"
        read_only_fields = ("recibido_en", "procesado", "maquina")


class DatoIoTReadSerializer(serializers.ModelSerializer):
    class Meta:
        model = DatoIoT
        fields = "__all__"


class DatoIoTResumenSerializer(serializers.Serializer):
    temperatura = serializers.DecimalField(max_digits=4, decimal_places=1)
    humedad = serializers.DecimalField(max_digits=4, decimal_places=1)
    puerta_abierta = serializers.BooleanField()
    codigos_error = serializers.ListField()
    senal_wifi = serializers.IntegerField()
    bateria_respaldo = serializers.IntegerField()
    recibido_en = serializers.DateTimeField()
