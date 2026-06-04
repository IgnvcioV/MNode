from .base import *  # noqa: F403, F401

DEBUG = True
ALLOWED_HOSTS = ["*"]

INSTALLED_APPS += [
    "django_extensions",
    "debug_toolbar",
]

MIDDLEWARE = ["debug_toolbar.middleware.DebugToolbarMiddleware"] + MIDDLEWARE

INTERNAL_IPS = ["127.0.0.1", "0.0.0.0", "localhost"]

CORS_ALLOW_ALL_ORIGINS = True

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": "vendomanager",
        "USER": "vendomanager",
        "PASSWORD": "vendomanager",
        "HOST": "localhost",
        "PORT": "5432",
    }
}
