from django.db import models
from django.core.validators import MinValueValidator
from common.mixins import AuditMixin
from common.enums import (
    TipoMantenimiento, EstadoMantenimiento, ResultadoMantenimiento,
    SeveridadAlerta, TipoAlerta,
)


class Mantenimiento(AuditMixin, models.Model):
    PRIORIDAD_CHOICES = [
        ("baja", "Baja"),
        ("media", "Media"),
        ("alta", "Alta"),
    ]

    maquina = models.ForeignKey(
        "maquinas.Maquina", on_delete=models.CASCADE,
        related_name="mantenimientos",
    )
    tipo = models.CharField(
        max_length=20, choices=TipoMantenimiento.choices(),
    )
    prioridad = models.CharField(
        max_length=10, choices=PRIORIDAD_CHOICES,
        default="media",
    )
    estado = models.CharField(
        max_length=20, choices=EstadoMantenimiento.choices(),
        default=EstadoMantenimiento.PROGRAMADO.value,
    )
    titulo = models.CharField(max_length=200)
    descripcion = models.TextField()
    notas_resolucion = models.TextField(blank=True, null=True)
    # Fechas
    fecha_programada = models.DateTimeField()
    fecha_inicio = models.DateTimeField(blank=True, null=True)
    fecha_completado = models.DateTimeField(blank=True, null=True)
    # Duración estimada en minutos
    duracion_estimada = models.IntegerField(
        validators=[MinValueValidator(1)], blank=True, null=True,
        help_text="Duración estimada en minutos",
    )
    # Asignación
    asignado_a = models.ForeignKey(
        "accounts.User", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="mantenimientos_asignados",
    )
    completado_por = models.ForeignKey(
        "accounts.User", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="mantenimientos_completados",
    )
    # Costos
    costo_repuestos = models.DecimalField(
        max_digits=10, decimal_places=2, blank=True, null=True, default=0,
    )
    costo_mano_obra = models.DecimalField(
        max_digits=10, decimal_places=2, blank=True, null=True, default=0,
    )
    costo_total = models.DecimalField(
        max_digits=10, decimal_places=2, blank=True, null=True, default=0,
    )
    # Resultado
    resultado = models.CharField(
        max_length=10, choices=ResultadoMantenimiento.choices(),
        blank=True, null=True,
    )
    alerta_generada = models.BooleanField(default=False)
    # Programa recurrente (si se genera desde uno)
    programa_origen = models.ForeignKey(
        "mantenimiento.MantenimientoProgramado", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="instancias",
    )

    class Meta:
        verbose_name = "Mantenimiento"
        verbose_name_plural = "Mantenimientos"
        ordering = ["-fecha_programada"]
        indexes = [
            models.Index(fields=["estado", "fecha_programada"]),
            models.Index(fields=["asignado_a", "estado"]),
        ]

    def __str__(self):
        return f"{self.get_tipo_display()}: {self.titulo}"

    def save(self, *args, **kwargs):
        # Auto-calcular costo total
        if self.costo_repuestos and self.costo_mano_obra:
            self.costo_total = self.costo_repuestos + self.costo_mano_obra
        elif self.costo_repuestos:
            self.costo_total = self.costo_repuestos
        elif self.costo_mano_obra:
            self.costo_total = self.costo_mano_obra
        super().save(*args, **kwargs)


class PiezaMantenimiento(models.Model):
    mantenimiento = models.ForeignKey(
        Mantenimiento, on_delete=models.CASCADE,
        related_name="piezas",
    )
    nombre = models.CharField(max_length=150)
    cantidad = models.IntegerField(validators=[MinValueValidator(1)], default=1)
    costo_unitario = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    proveedor = models.CharField(max_length=100, blank=True, null=True)
    notas = models.TextField(blank=True, null=True)

    class Meta:
        verbose_name = "Pieza de mantenimiento"
        verbose_name_plural = "Piezas de mantenimiento"

    @property
    def costo_total(self):
        return self.cantidad * self.costo_unitario

    def __str__(self):
        return f"{self.nombre} x{self.cantidad}"


class ImagenMantenimiento(models.Model):
    mantenimiento = models.ForeignKey(
        Mantenimiento, on_delete=models.CASCADE,
        related_name="imagenes",
    )
    imagen = models.ImageField(upload_to="mantenimientos/")
    descripcion = models.CharField(max_length=200, blank=True, null=True)
    subida_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Imagen de mantenimiento"
        verbose_name_plural = "Imágenes de mantenimiento"
        ordering = ["subida_en"]

    def __str__(self):
        return f"Imagen {self.id} - {self.mantenimiento.titulo[:30]}"


class NotaMantenimiento(models.Model):
    """Notas internas/timeline de un mantenimiento."""
    mantenimiento = models.ForeignKey(
        Mantenimiento, on_delete=models.CASCADE,
        related_name="notas",
    )
    usuario = models.ForeignKey(
        "accounts.User", on_delete=models.SET_NULL,
        null=True, blank=True,
    )
    contenido = models.TextField()
    tipo = models.CharField(max_length=20, choices=[
        ("comentario", "Comentario"),
        ("cambio_estado", "Cambio de estado"),
        ("hallazgo", "Hallazgo"),
        ("cierre", "Cierre"),
    ], default="comentario")
    creada_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Nota de mantenimiento"
        verbose_name_plural = "Notas de mantenimiento"
        ordering = ["creada_en"]

    def __str__(self):
        return f"[{self.get_tipo_display()}] {self.contenido[:50]}"


class MantenimientoProgramado(AuditMixin, models.Model):
    """Programa de mantenimiento recurrente."""
    FRECUENCIA_CHOICES = [
        ("diario", "Diario"),
        ("semanal", "Semanal"),
        ("quincenal", "Quincenal"),
        ("mensual", "Mensual"),
        ("bimestral", "Bimestral"),
        ("trimestral", "Trimestral"),
        ("semestral", "Semestral"),
        ("anual", "Anual"),
    ]

    maquina = models.ForeignKey(
        "maquinas.Maquina", on_delete=models.CASCADE,
        related_name="programas_mantenimiento",
    )
    tipo = models.CharField(
        max_length=20, choices=TipoMantenimiento.choices(),
    )
    titulo = models.CharField(max_length=200)
    descripcion = models.TextField()
    frecuencia = models.CharField(max_length=15, choices=FRECUENCIA_CHOICES)
    dia_preferido = models.IntegerField(
        validators=[MinValueValidator(1)],
        blank=True, null=True,
        help_text="Día del mes (1-31) o día de semana (1=Lun, 7=Dom)",
    )
    asignado_a = models.ForeignKey(
        "accounts.User", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="programas_asignados",
    )
    duracion_estimada = models.IntegerField(
        validators=[MinValueValidator(1)], blank=True, null=True,
        help_text="Duración estimada en minutos",
    )
    activo = models.BooleanField(default=True)
    ultima_generacion = models.DateTimeField(blank=True, null=True)

    class Meta:
        verbose_name = "Programa de mantenimiento"
        verbose_name_plural = "Programas de mantenimiento"

    def __str__(self):
        return f"{self.get_frecuencia_display()} - {self.titulo}"
