from django.contrib import admin
from .models import SlotMaquina, RegistroInventario


@admin.register(SlotMaquina)
class SlotMaquinaAdmin(admin.ModelAdmin):
    list_display = ("maquina", "numero_slot", "producto", "cantidad_actual", "capacidad")
    list_filter = ("maquina", "producto")
    search_fields = ("maquina__numero_serie", "producto__nombre")
    readonly_fields = ("cantidad_actual",)


@admin.register(RegistroInventario)
class RegistroInventarioAdmin(admin.ModelAdmin):
    list_display = ("maquina", "producto", "tipo_cambio", "diferencia", "fuente", "timestamp")
    list_filter = ("tipo_cambio", "fuente", "timestamp")
    search_fields = ("maquina__numero_serie", "producto__nombre")
    readonly_fields = ("timestamp",)
