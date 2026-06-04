from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "rol", "telefono", "is_active")
    list_filter = ("rol", "is_active", "is_staff")
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Información adicional", {
            "fields": ("rol", "telefono", "condominios_asignados", "notificaciones_activadas"),
        }),
    )
