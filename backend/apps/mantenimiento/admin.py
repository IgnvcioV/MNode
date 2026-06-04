from django.contrib import admin
from .models import Mantenimiento


@admin.register(Mantenimiento)
class MantenimientoAdmin(admin.ModelAdmin):
    list_display = ("titulo", "maquina", "tipo", "estado", "fecha_programada", "asignado_a")
    list_filter = ("tipo", "estado", "resultado")
    search_fields = ("titulo", "descripcion", "maquina__numero_serie")
    date_hierarchy = "fecha_programada"
    readonly_fields = ("alerta_generada",)
