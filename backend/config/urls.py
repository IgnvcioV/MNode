"""
Django Ninja API v2 - Endpoints modernos y eficientes.
Django REST Framework API v1 - Endpoints CRUD tradicionales.
"""
from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

from .api_v1 import api_v1_urlpatterns
from .api_v2 import ninja_api

urlpatterns = [
    # Healthcheck (público)
    path("health/", lambda r: JsonResponse({"status": "ok", "service": "vendomanager"}), name="health"),
    # Admin
    path("admin/", admin.site.urls),
    # API v1 (DRF)
    path("api/v1/", include(api_v1_urlpatterns)),
    # API v2 (Django Ninja)
    path("api/v2/", ninja_api.urls),
]

if settings.DEBUG:
    import debug_toolbar
    urlpatterns = [path("__debug__/", include(debug_toolbar.urls))] + urlpatterns
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
