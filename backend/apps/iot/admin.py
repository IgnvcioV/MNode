from django.contrib import admin
from .models import DatoIoT


@admin.register(DatoIoT)
class DatoIoTAdmin(admin.ModelAdmin):
    list_display = ("maquina", "temperatura", "humedad", "codigos_error", "recibido_en", "procesado")
    list_filter = ("procesado", "recibido_en")
    search_fields = ("maquina__numero_serie",)
    readonly_fields = ("recibido_en",)
