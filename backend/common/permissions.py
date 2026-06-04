from rest_framework import permissions


class IsAdmin(permissions.BasePermission):
    """Permiso solo para administradores."""

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.rol == "admin"


class IsTecnico(permissions.BasePermission):
    """Permiso solo para técnicos."""

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.rol == "tecnico"


class IsAdminOrReadOnly(permissions.BasePermission):
    """Admin puede modificar, técnico solo lectura."""

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user.rol == "admin"


class IsAssignedTecnico(permissions.BasePermission):
    """
    Permiso para que los técnicos solo vean/editen
    recursos asignados a su condominio.
    """

    def has_object_permission(self, request, view, obj):
        if request.user.rol == "admin":
            return True
        if hasattr(obj, "ubicacion") and hasattr(obj.ubicacion, "condominio"):
            return obj.ubicacion.condominio in request.user.condominios_asignados.all()
        if hasattr(obj, "condominio"):
            return obj.condominio in request.user.condominios_asignados.all()
        return False
