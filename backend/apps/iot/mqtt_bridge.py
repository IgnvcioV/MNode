"""
Bridge MQTT → Django para recibir telemetría de máquinas IoT.

Uso:
    python -m apps.iot.mqtt_bridge

Esto ejecuta un worker que se suscribe a Mosquitto y crea DatoIoT
en la base de datos, encolando el procesamiento a Celery.
"""
import json
import os
import sys
import time

# Agregar backend al path y configurar Django
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")

import django
django.setup()

import paho.mqtt.client as mqtt
from django.utils import timezone

from apps.iot.models import DatoIoT
from apps.maquinas.models import Maquina
from apps.iot.tasks import procesar_dato_iot

# Configuración MQTT
MQTT_BROKER = os.environ.get("MQTT_BROKER", "localhost")
MQTT_PORT = int(os.environ.get("MQTT_PORT", "1883"))
MQTT_TOPIC = os.environ.get("MQTT_TOPIC", "vendo/+/telemetry")
MQTT_CLIENT_ID = os.environ.get("MQTT_CLIENT_ID", "vendomanager-bridge")


def on_connect(client, userdata, flags, rc):
    print(f"[MQTT Bridge] Conectado a {MQTT_BROKER}:{MQTT_PORT} (rc={rc})")
    client.subscribe(MQTT_TOPIC)
    print(f"[MQTT Bridge] Suscrito a: {MQTT_TOPIC}")


def on_disconnect(client, userdata, rc):
    print(f"[MQTT Bridge] Desconectado (rc={rc}). Reconectando en 5s...")
    time.sleep(5)
    try:
        client.reconnect()
    except Exception as e:
        print(f"[MQTT Bridge] Error al reconectar: {e}")


def on_message(client, userdata, msg):
    """Procesa mensajes MQTT de telemetría."""
    try:
        payload = json.loads(msg.payload.decode())
        topic = msg.topic

        parts = topic.split("/")
        if len(parts) < 3:
            print(f"[MQTT Bridge] Topic inválido: {topic}")
            return

        identifier = parts[1]

        try:
            maquina = Maquina.objects.get(iot_identificador=identifier, iot_habilitado=True)
        except Maquina.DoesNotExist:
            print(f"[MQTT Bridge] Máquina no encontrada: {identifier}")
            return

        dato = DatoIoT.objects.create(
            maquina=maquina,
            temperatura=payload.get("temperatura"),
            humedad=payload.get("humedad"),
            puerta_abierta=payload.get("puerta_abierta"),
            vibracion=payload.get("vibracion"),
            voltaje=payload.get("voltaje"),
            codigos_error=payload.get("codigos_error", []),
            stock_slots=payload.get("stock_slots"),
            firmware_version=payload.get("firmware_version"),
            senal_wifi=payload.get("senal_wifi"),
            bateria_respaldo=payload.get("bateria_respaldo"),
        )

        procesar_dato_iot.delay(dato.id)
        print(f"[MQTT Bridge] Dato IoT #{dato.id} recibido de {maquina.numero_serie}")

    except json.JSONDecodeError:
        print(f"[MQTT Bridge] Payload JSON inválido: {msg.payload}")
    except Exception as e:
        print(f"[MQTT Bridge] Error: {e}")


def run():
    client = mqtt.Client(client_id=MQTT_CLIENT_ID)
    client.on_connect = on_connect
    client.on_disconnect = on_disconnect
    client.on_message = on_message

    # Auto-reconnect
    client.reconnect_delay_set(min_delay=1, max_delay=60)

    try:
        print(f"[MQTT Bridge] Conectando a {MQTT_BROKER}:{MQTT_PORT}...")
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        client.loop_forever()
    except KeyboardInterrupt:
        print("[MQTT Bridge] Deteniendo...")
        client.disconnect()
    except Exception as e:
        print(f"[MQTT Bridge] Error de conexión: {e}")


if __name__ == "__main__":
    run()
