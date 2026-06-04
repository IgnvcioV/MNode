from django.db import models


class AuditMixin(models.Model):
    """Mixin para agregar timestamps de auditoría a los modelos."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class ActivoMixin(models.Model):
    """Mixin para soft-delete / activo."""

    activo = models.BooleanField(default=True)

    class Meta:
        abstract = True
