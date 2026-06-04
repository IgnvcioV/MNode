from django.utils import timezone
from rest_framework import serializers
from .models import (
    Mantenimiento, PiezaMantenimiento, ImagenMantenimiento,
    NotaMantenimiento, MantenimientoProgramado,
)


class PiezaMantenimientoSerializer(serializers.ModelSerializer):
    costo_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = PiezaMantenimiento
        fields = "__all__"


class ImagenMantenimientoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImagenMantenimiento
        fields = "__all__"
        read_only_fields = ("subida_en",)


class NotaMantenimientoSerializer(serializers.ModelSerializer):
    usuario_nombre = serializers.CharField(source="usuario.get_full_name", read_only=True)

    class Meta:
        model = NotaMantenimiento
        fields = "__all__"
        read_only_fields = ("creada_en",)


class MantenimientoListSerializer(serializers.ModelSerializer):
    tipo_display = serializers.CharField(source="get_tipo_display", read_only=True)
    estado_display = serializers.CharField(source="get_estado_display", read_only=True)
    prioridad_display = serializers.CharField(source="get_prioridad_display", read_only=True)
    maquina_info = serializers.CharField(source="maquina.numero_serie", read_only=True)
    maquina_tipo = serializers.CharField(source="maquina.get_tipo_display", read_only=True)
    condominio = serializers.CharField(source="maquina.ubicacion.condominio.nombre", read_only=True)
    asignado_a_nombre = serializers.CharField(
        source="asignado_a.get_full_name", read_only=True,
    )

    class Meta:
        model = Mantenimiento
        fields = (
            "id", "titulo", "tipo", "tipo_display",
            "prioridad", "prioridad_display",
            "estado", "estado_display",
            "maquina", "maquina_info", "maquina_tipo", "condominio",
            "asignado_a", "asignado_a_nombre",
            "fecha_programada", "fecha_inicio", "fecha_completado",
            "resultado", "duracion_estimada",
        )


class MantenimientoDetailSerializer(serializers.ModelSerializer):
    piezas = PiezaMantenimientoSerializer(many=True, read_only=True)
    imagenes = ImagenMantenimientoSerializer(many=True, read_only=True)
    notas = NotaMantenimientoSerializer(many=True, read_only=True)
    completado_por_nombre = serializers.CharField(
        source="completado_por.get_full_name", read_only=True,
    )

    class Meta:
        model = Mantenimiento
        fields = "__all__"
        read_only_fields = ("alerta_generada", "costo_total")


class MantenimientoCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mantenimiento
        fields = (
            "maquina", "tipo", "prioridad", "titulo", "descripcion",
            "fecha_programada", "asignado_a", "duracion_estimada",
        )


class MantenimientoCompletarSerializer(serializers.Serializer):
    resultado = serializers.ChoiceField(choices=["exitoso", "parcial", "fallido"])
    notas_resolucion = serializers.CharField(required=False, allow_blank=True)
    costo_repuestos = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False, default=0,
    )
    costo_mano_obra = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False, default=0,
    )
    piezas = PiezaMantenimientoSerializer(many=True, required=False)


class CalendarMantenimientoSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    titulo = serializers.CharField()
    maquina = serializers.CharField()
    tipo = serializers.CharField()
    estado = serializers.CharField()
    prioridad = serializers.CharField()
    fecha_programada = serializers.DateTimeField()
    asignado_a = serializers.CharField(allow_null=True)
    # Para calendario
    start = serializers.DateTimeField(source="fecha_programada")
    end = serializers.SerializerMethodField()
    color = serializers.SerializerMethodField()

    def get_end(self, obj):
        if obj.duracion_estimada:
            return obj.fecha_programada + timezone.timedelta(minutes=obj.duracion_estimada)
        return obj.fecha_programada + timezone.timedelta(hours=1)

    def get_color(self, obj):
        colors = {
            "programado": "#3b82f6",
            "en_progreso": "#f59e0b",
            "completado": "#10b981",
            "cancelado": "#6b7280",
        }
        return colors.get(obj.estado, "#3b82f6")


class MantenimientoProgramadoSerializer(serializers.ModelSerializer):
    frecuencia_display = serializers.CharField(source="get_frecuencia_display", read_only=True)
    tipo_display = serializers.CharField(source="get_tipo_display", read_only=True)
    maquina_info = serializers.CharField(source="maquina.numero_serie", read_only=True)

    class Meta:
        model = MantenimientoProgramado
        fields = "__all__"
