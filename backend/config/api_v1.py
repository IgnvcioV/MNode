from django.urls import path, include

api_v1_urlpatterns = [
    path("auth/", include("apps.accounts.urls")),
    path("", include("apps.condominios.urls")),
    path("", include("apps.maquinas.urls")),
    path("", include("apps.productos.urls")),
    path("", include("apps.inventario.urls")),
    path("", include("apps.mantenimiento.urls")),
    path("", include("apps.iot.urls")),
    path("", include("apps.alertas.urls")),
]
