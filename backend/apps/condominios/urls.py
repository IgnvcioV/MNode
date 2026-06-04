from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"condominios", views.CondominioViewSet)
router.register(r"ubicaciones", views.UbicacionViewSet)

urlpatterns = router.urls
