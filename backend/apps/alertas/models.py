from django.db import models
from common.enums import TipoAlerta, SeveridadAlerta


class Alerta(models.Model):
    maquina = models.ForeignKey(
        "maquinas.Maquina", on_delete=models.CASCADE,
        related_name="alertas",
    )
    tipo = models.CharField(
        max_length=30, choices=TipoAlerta.choices(),
    )
    severidad = models.CharField(
        max_length=10, choices=SeveridadAlerta.choices(),
        default=SeveridadAlerta.INFO.value,
    )
    titulo = models.CharField(max_length=200)
    descripcion = models.TextField()
    leida = models.BooleanField(default=False)
    resuelta = models.BooleanField(default=False)
    resuelta_por = models.ForeignKey(
        "accounts.User", on_delete=models.SET_NULL,
        null=True, blank=True,
    )
    resuelta_en = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Alerta"
        verbose_name_plural = "Alertas"
        ordering = ["-created_at"]

    def __str__(self):
        return f"[{self.get_severidad_display()}] {self.titulo}"
