from django.contrib import admin
from .models import Alerta


@admin.register(Alerta)
class AlertaAdmin(admin.ModelAdmin):
    list_display = ("titulo", "tipo", "severidad", "maquina", "leida", "resuelta", "created_at")
    list_filter = ("tipo", "severidad", "leida", "resuelta")
    search_fields = ("titulo", "descripcion", "maquina__numero_serie")
    readonly_fields = ("created_at",)
