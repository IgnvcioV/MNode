from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"slots", views.SlotMaquinaViewSet)
router.register(r"registros-inventario", views.RegistroInventarioViewSet)

urlpatterns = [
    path("maquinas/<int:pk>/reabastecer/",
         views.ReabastecerViewSet.as_view({"post": "reabastecer"}),
         name="maquina-reabastecer"),
    path("", include(router.urls)),
]
