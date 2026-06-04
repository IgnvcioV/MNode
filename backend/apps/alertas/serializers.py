from rest_framework import serializers
from .models import Alerta


class AlertaSerializer(serializers.ModelSerializer):
    severidad_display = serializers.CharField(source="get_severidad_display", read_only=True)
    tipo_display = serializers.CharField(source="get_tipo_display", read_only=True)
    maquina_info = serializers.CharField(source="maquina.numero_serie", read_only=True)

    class Meta:
        model = Alerta
        fields = "__all__"
        read_only_fields = ("created_at", "resuelta_en")
