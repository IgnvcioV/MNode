import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async

from .models import DatoIoT


class IoTConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer para telemetría IoT en tiempo real."""

    async def connect(self):
        self.maquina_id = self.scope["url_route"]["kwargs"].get("maquina_id")
        self.maquina_group = f"iot_{self.maquina_id}"
        self.global_group = "iot_global"

        # Unirse al grupo de la máquina específica
        await self.channel_layer.group_add(self.maquina_group, self.channel_name)
        # Unirse al grupo global (para dashboard general)
        await self.channel_layer.group_add(self.global_group, self.channel_name)

        await self.accept()

        # Enviar último dato conocido al conectar
        ultimo = await self.get_ultimo_dato()
        if ultimo:
            await self.send(text_data=json.dumps({
                "type": "iot_initial",
                "data": ultimo,
            }))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.maquina_group, self.channel_name)
        await self.channel_layer.group_discard(self.global_group, self.channel_name)

    async def receive(self, text_data):
        """Recibe mensajes del cliente (suscribirse a máquinas, etc)."""
        try:
            data = json.loads(text_data)
            if data.get("action") == "subscribe" and data.get("maquinas"):
                for mid in data["maquinas"]:
                    group = f"iot_{mid}"
                    await self.channel_layer.group_add(group, self.channel_name)
        except json.JSONDecodeError:
            pass

    async def iot_telemetry(self, event):
        """Recibe broadcast del grupo y lo envía al WebSocket."""
        await self.send(text_data=json.dumps({
            "type": "iot_telemetry",
            "data": event["data"],
        }))

    @database_sync_to_async
    def get_ultimo_dato(self):
        if not self.maquina_id:
            return None
        try:
            ultimo = DatoIoT.objects.filter(
                maquina_id=self.maquina_id,
            ).select_related("maquina").first()
            if not ultimo:
                return None
            return {
                "maquina_id": ultimo.maquina_id,
                "maquina_serie": ultimo.maquina.numero_serie,
                "temperatura": float(ultimo.temperatura) if ultimo.temperatura else None,
                "humedad": float(ultimo.humedad) if ultimo.humedad else None,
                "puerta_abierta": ultimo.puerta_abierta,
                "senal_wifi": ultimo.senal_wifi,
                "bateria_respaldo": ultimo.bateria_respaldo,
                "codigos_error": ultimo.codigos_error,
                "recibido_en": ultimo.recibido_en.isoformat(),
            }
        except DatoIoT.DoesNotExist:
            return None


class IoTGlobalConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer para dashboard global de IoT."""

    async def connect(self):
        await self.channel_layer.group_add("iot_global", self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard("iot_global", self.channel_name)

    async def iot_telemetry(self, event):
        await self.send(text_data=json.dumps({
            "type": "iot_telemetry",
            "data": event["data"],
        }))

    async def iot_alerta(self, event):
        await self.send(text_data=json.dumps({
            "type": "iot_alerta",
            "data": event["data"],
        }))
