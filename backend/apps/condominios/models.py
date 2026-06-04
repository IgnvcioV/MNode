from django.db import models
from common.mixins import AuditMixin, ActivoMixin
from common.enums import NivelRiesgo


class Condominio(AuditMixin, ActivoMixin, models.Model):
    nombre = models.CharField(max_length=100)
    rut = models.CharField(max_length=20, unique=True)
    direccion = models.TextField()
    comuna = models.CharField(max_length=50)
    ciudad = models.CharField(max_length=50, default="Santiago")
    contacto_nombre = models.CharField(max_length=100, blank=True, null=True)
    contacto_telefono = models.CharField(max_length=20, blank=True, null=True)
    contacto_email = models.EmailField(blank=True, null=True)
    notas = models.TextField(blank=True, null=True)

    class Meta:
        verbose_name = "Condominio"
        verbose_name_plural = "Condominios"

    def __str__(self):
        return self.nombre


class Ubicacion(AuditMixin, ActivoMixin, models.Model):
    condominio = models.ForeignKey(
        Condominio, on_delete=models.CASCADE,
        related_name="ubicaciones",
    )
    nombre = models.CharField(max_length=100)
    piso = models.CharField(max_length=20, blank=True, null=True)
    area = models.CharField(max_length=50, blank=True, null=True)
    nivel_riesgo = models.CharField(
        max_length=10, choices=NivelRiesgo.choices(),
        default=NivelRiesgo.BAJO.value,
    )
    instrucciones_acceso = models.TextField(blank=True, null=True)
    tiene_camaras = models.BooleanField(default=False)
    notas = models.TextField(blank=True, null=True)

    class Meta:
        verbose_name = "Ubicación"
        verbose_name_plural = "Ubicaciones"

    def __str__(self):
        return f"{self.nombre} - {self.condominio.nombre}"
