from django.contrib import admin
from .models import Maquina


@admin.register(Maquina)
class MaquinaAdmin(admin.ModelAdmin):
    list_display = ("numero_serie", "tipo", "modelo", "estado", "ubicacion", "stock_actual", "iot_habilitado")
    list_filter = ("tipo", "estado", "iot_habilitado", "activo")
    search_fields = ("numero_serie", "modelo", "iot_identificador")
    readonly_fields = ("stock_actual", "ultimo_mantenimiento", "iot_ultimo_ping")
    fieldsets = (
        ("Información General", {
            "fields": ("tipo", "modelo", "numero_serie", "ubicacion", "estado"),
        }),
        ("Instalación", {
            "fields": ("fecha_instalacion", "capacidad_total", "stock_actual"),
        }),
        ("IoT", {
            "fields": ("iot_habilitado", "iot_identificador", "iot_ultimo_ping", "iot_firmware"),
            "classes": ("collapse",),
        }),
        ("Temperatura", {
            "fields": ("temperatura_min", "temperatura_max"),
            "classes": ("collapse",),
        }),
        ("Auditoría", {
            "fields": ("ultimo_mantenimiento",),
        }),
    )
