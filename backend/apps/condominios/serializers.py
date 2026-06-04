from rest_framework import serializers
from .models import Condominio, Ubicacion


class CondominioSerializer(serializers.ModelSerializer):
    ubicaciones_count = serializers.SerializerMethodField()

    class Meta:
        model = Condominio
        fields = "__all__"

    def get_ubicaciones_count(self, obj):
        return obj.ubicaciones.filter(activo=True).count()


class CondominioListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Condominio
        fields = ("id", "nombre", "rut", "comuna", "direccion", "activo")


class UbicacionSerializer(serializers.ModelSerializer):
    condominio_nombre = serializers.CharField(source="condominio.nombre", read_only=True)

    class Meta:
        model = Ubicacion
        fields = "__all__"
