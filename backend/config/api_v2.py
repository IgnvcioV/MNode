from ninja import NinjaAPI
from ninja.security import HttpBearer

from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken


class AuthBearer(HttpBearer):
    def authenticate(self, request, token):
        auth = JWTAuthentication()
        try:
            validated_token = auth.get_validated_token(token)
            return auth.get_user(validated_token)
        except InvalidToken:
            return None


ninja_api = NinjaAPI(
    title="VendoManager API",
    version="2.0.0",
    description="API de gestión de máquinas expendedoras",
    auth=AuthBearer(),
    docs_url="/docs",
    openapi_url="/openapi.json",
)

# Register routers
from apps.dashboard.api import router as dashboard_router
from apps.alertas.api import router as alertas_router
from apps.iot.api import router as iot_router

ninja_api.add_router("/dashboard/", dashboard_router, tags=["Dashboard"])
ninja_api.add_router("/alertas/", alertas_router, tags=["Alertas"])
ninja_api.add_router("/iot/", iot_router, tags=["IoT"])
