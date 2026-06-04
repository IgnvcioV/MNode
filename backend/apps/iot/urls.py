from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"iot/datos", views.DatoIoTViewSet)
router.register(r"iot/receive", views.IoTReceiveViewSet, basename="iot-receive")

urlpatterns = router.urls
