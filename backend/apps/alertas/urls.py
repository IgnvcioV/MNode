from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"alertas", views.AlertaViewSet)

urlpatterns = router.urls
