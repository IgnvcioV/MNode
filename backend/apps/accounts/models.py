from django.db import models
from django.contrib.auth.models import AbstractUser

from common.enums import RolUsuario


class User(AbstractUser):
    rol = models.CharField(
        max_length=10, choices=RolUsuario.choices(),
        default=RolUsuario.TECNICO.value,
    )
    telefono = models.CharField(max_length=20, blank=True, null=True)
    condominios_asignados = models.ManyToManyField(
        "condominios.Condominio", blank=True,
        related_name="usuarios_asignados",
    )
    notificaciones_activadas = models.BooleanField(default=True)
    ultimo_acceso_app = models.DateTimeField(blank=True, null=True)

    class Meta:
        verbose_name = "Usuario"
        verbose_name_plural = "Usuarios"

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.get_rol_display()})"
