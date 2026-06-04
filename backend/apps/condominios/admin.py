from django.contrib import admin
from .models import Condominio, Ubicacion


@admin.register(Condominio)
class CondominioAdmin(admin.ModelAdmin):
    list_display = ("nombre", "rut", "comuna", "activo", "created_at")
    list_filter = ("activo", "comuna", "ciudad")
    search_fields = ("nombre", "rut", "direccion")


@admin.register(Ubicacion)
class UbicacionAdmin(admin.ModelAdmin):
    list_display = ("nombre", "condominio", "area", "nivel_riesgo", "activo")
    list_filter = ("nivel_riesgo", "activo", "tiene_camaras")
    search_fields = ("nombre", "condominio__nombre")
