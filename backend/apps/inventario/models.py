from django.db import models
from django.core.validators import MinValueValidator

from common.mixins import AuditMixin
from common.enums import TipoCambioInventario, FuenteCambio


class SlotMaquina(AuditMixin, models.Model):
    maquina = models.ForeignKey(
        "maquinas.Maquina", on_delete=models.CASCADE,
        related_name="slots",
    )
    producto = models.ForeignKey(
        "productos.Producto", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="slots",
    )
    numero_slot = models.IntegerField(validators=[MinValueValidator(1)])
    capacidad = models.IntegerField(
        validators=[MinValueValidator(1)], default=10,
    )
    cantidad_actual = models.IntegerField(default=0)
    posicion_fila = models.IntegerField(blank=True, null=True)
    posicion_columna = models.IntegerField(blank=True, null=True)

    class Meta:
        verbose_name = "Slot de Máquina"
        verbose_name_plural = "Slots de Máquinas"
        unique_together = ("maquina", "numero_slot")

    def __str__(self):
        return f"Slot {self.numero_slot} - {self.maquina.numero_serie[:8]}"


class RegistroInventario(models.Model):
    maquina = models.ForeignKey(
        "maquinas.Maquina", on_delete=models.CASCADE,
        related_name="registros_inventario",
    )
    producto = models.ForeignKey(
        "productos.Producto", on_delete=models.SET_NULL,
        null=True, blank=True,
    )
    slot = models.ForeignKey(
        SlotMaquina, on_delete=models.SET_NULL,
        null=True, blank=True,
    )
    tipo_cambio = models.CharField(
        max_length=30, choices=TipoCambioInventario.choices(),
    )
    cantidad_anterior = models.IntegerField()
    cantidad_nueva = models.IntegerField()
    diferencia = models.IntegerField()
    usuario = models.ForeignKey(
        "accounts.User", on_delete=models.SET_NULL,
        null=True, blank=True,
    )
    fuente = models.CharField(
        max_length=10, choices=FuenteCambio.choices(),
        default=FuenteCambio.MANUAL.value,
    )
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    notas = models.TextField(blank=True, null=True)

    class Meta:
        verbose_name = "Registro de Inventario"
        verbose_name_plural = "Registros de Inventario"
        ordering = ["-timestamp"]

    def __str__(self):
        return f"{self.get_tipo_cambio_display()} - {self.maquina} ({self.diferencia})"
