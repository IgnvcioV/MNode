from django.urls import re_path

from . import consumers

websocket_urlpatterns = [
    re_path(r"ws/iot/maquina/(?P<maquina_id>\d+)/$", consumers.IoTConsumer.as_asgi()),
    re_path(r"ws/iot/global/$", consumers.IoTGlobalConsumer.as_asgi()),
]
