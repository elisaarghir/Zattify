#!/bin/python3.12

import os
import json
import time
import threading
from dotenv import load_dotenv
import paho.mqtt.client as mqtt
from influxdb_client_3 import InfluxDBClient3, Point

load_dotenv()

# --- Config ---
MQTT_BROKER = os.getenv("MQTT_BROKER")
MQTT_PORT = int(os.getenv("MQTT_PORT"))
MQTT_TOPIC = os.getenv("MQTT_TOPIC")

INFLUX_HOST = os.getenv("INFLUX_HOST")
INFLUX_TOKEN = os.getenv("INFLUX_TOKEN")
INFLUX_DB = os.getenv("INFLUX_DB")

BUFFER_FLUSH_INTERVAL = 5  # seconds
STATUS_UPDATE_INTERVAL = 1  # seconds

# --- InfluxDB ---
influx_client = InfluxDBClient3(token=INFLUX_TOKEN, host=INFLUX_HOST, database=INFLUX_DB)

# --- Write buffer ---
write_buffer = []
buffer_lock = threading.Lock()

# --- Live status throttle ---
last_status_update = 0
status_lock = threading.Lock()


def update_live_status(payload, measurement):
    """Update live status JSON, throttled to once per STATUS_UPDATE_INTERVAL."""
    global last_status_update
    now = time.time()

    with status_lock:
        if now - last_status_update < STATUS_UPDATE_INTERVAL:
            return
        last_status_update = now

    p_val = payload.get("p") or payload.get("active_power")
    status_data = {
        "value": round(float(p_val), 2) if p_val else 0,
        "source": measurement,
    }

    try:
        with open("live_status.json", "w") as f:
            json.dump(status_data, f)
    except IOError as e:
        print(f"  Eroare scriere live_status.json: {e}")


def get_measurement(topic):
    """Map MQTT topic to InfluxDB measurement name."""
    if "PAC4200" in topic:
        return "centrala_PAC4200"
    elif "MA400" in topic:
        return "centrala_MA400"
    elif "UMG96RM" in topic:
        return "centrala_UMG96RM"
    elif "powermeter" in topic:
        return "powermeter_general"
    return None


def process_message(msg):
    """Process a single MQTT message (runs in its own thread)."""
    try:
        topic = msg.topic
        payload = json.loads(msg.payload.decode())

        measurement = get_measurement(topic)
        if not measurement:
            return

        update_live_status(payload, measurement)

        clean_topic = topic.strip("/").replace("/", "_")
        point = Point(measurement).tag("topic", clean_topic)

        for key, value in payload.items():
            clean_key = key.replace(" ", "_")
            if isinstance(value, bool):
                point.field(clean_key, value)
            elif isinstance(value, (int, float)):
                point.field(clean_key, float(value))
            elif value is not None:
                point.field(clean_key, str(value))

        with buffer_lock:
            write_buffer.append(point)

        print(f"  [{measurement}] Punct adăugat în buffer.")

    except Exception as e:
        print(f"  Eroare procesare: {e}")


def flush_buffer():
    """Periodically flush buffered points to InfluxDB."""
    while True:
        time.sleep(BUFFER_FLUSH_INTERVAL)
        with buffer_lock:
            if not write_buffer:
                continue
            batch = write_buffer.copy()
            write_buffer.clear()

        try:
            influx_client.write(batch)
            print(f"  Flush: {len(batch)} puncte scrise în InfluxDB.")
        except Exception as e:
            print(f"  Eroare flush InfluxDB: {e}")
            # Put failed points back in the buffer for retry
            with buffer_lock:
                write_buffer.extend(batch)


# --- MQTT callbacks ---
def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        print("Conectat la Broker. Datele curg spre InfluxDB...")
        client.subscribe(MQTT_TOPIC, qos=1)
    else:
        print(f"Conexiune eșuată, cod: {rc}")


def on_disconnect(client, userdata, rc, properties=None, reason_code=None):
    print(f"Deconectat de la broker (rc={rc}). Se reîncearcă...")


def on_message(client, userdata, msg):
    threading.Thread(target=process_message, args=(msg,), daemon=True).start()


# --- Start flush thread ---
threading.Thread(target=flush_buffer, daemon=True).start()

# --- MQTT client ---
mqtt_client = mqtt.Client(callback_api_version=mqtt.CallbackAPIVersion.VERSION2)
mqtt_client.on_connect = on_connect
mqtt_client.on_disconnect = on_disconnect
mqtt_client.on_message = on_message

mqtt_client.connect(MQTT_BROKER, MQTT_PORT, 60)
mqtt_client.loop_forever()