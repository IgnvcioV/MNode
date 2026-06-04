from django.db import models


class DatoIoT(models.Model):
    maquina = models.ForeignKey(
        "maquinas.Maquina", on_delete=models.CASCADE,
        related_name="datos_iot",
    )
    temperatura = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True)
    humedad = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True)
    puerta_abierta = models.BooleanField(blank=True, null=True)
    vibracion = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    voltaje = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    codigos_error = models.JSONField(default=list, blank=True)
    stock_slots = models.JSONField(blank=True, null=True)
    firmware_version = models.CharField(max_length=20, blank=True, null=True)
    senal_wifi = models.IntegerField(blank=True, null=True)
    bateria_respaldo = models.IntegerField(blank=True, null=True)
    recibido_en = models.DateTimeField(auto_now_add=True, db_index=True)
    procesado = models.BooleanField(default=False)

    class Meta:
        verbose_name = "Dato IoT"
        verbose_name_plural = "Datos IoT"
        ordering = ["-recibido_en"]

    def __str__(self):
        return f"IoT {self.maquina.numero_serie[:8]} @ {self.recibido_en.strftime('%H:%M')}"
