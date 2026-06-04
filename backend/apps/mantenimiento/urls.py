from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"mantenimientos", views.MantenimientoViewSet)
router.register(r"programas-mantenimiento", views.MantenimientoProgramadoViewSet)

urlpatterns = router.urls
