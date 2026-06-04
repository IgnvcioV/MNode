from django.db import models
from django.core.validators import MinValueValidator

from common.mixins import AuditMixin, ActivoMixin
from common.enums import TipoMaquina, EstadoMaquina


class Maquina(AuditMixin, ActivoMixin, models.Model):
    tipo = models.CharField(
        max_length=30, choices=TipoMaquina.choices(),
    )
    modelo = models.CharField(max_length=100)
    numero_serie = models.CharField(max_length=50, unique=True)
    ubicacion = models.ForeignKey(
        "condominios.Ubicacion", on_delete=models.SET_NULL,
        null=True, related_name="maquinas",
    )
    estado = models.CharField(
        max_length=30, choices=EstadoMaquina.choices(),
        default=EstadoMaquina.PENDIENTE_INSTALACION.value,
    )
    fecha_instalacion = models.DateField(blank=True, null=True)
    ultimo_mantenimiento = models.DateTimeField(blank=True, null=True)
    capacidad_total = models.IntegerField(
        validators=[MinValueValidator(1)], default=20,
    )
    stock_actual = models.IntegerField(default=0)
    # IoT
    iot_habilitado = models.BooleanField(default=False)
    iot_identificador = models.CharField(max_length=50, unique=True, blank=True, null=True)
    iot_ultimo_ping = models.DateTimeField(blank=True, null=True)
    iot_firmware = models.CharField(max_length=50, blank=True, null=True)
    # Temperatura
    temperatura_min = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True)
    temperatura_max = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True)

    class Meta:
        verbose_name = "Máquina"
        verbose_name_plural = "Máquinas"

    def __str__(self):
        return f"{self.get_tipo_display()} #{self.numero_serie[:8]}"

    def stock_percent(self):
        if self.capacidad_total:
            return int((self.stock_actual / self.capacidad_total) * 100)
        return 0
