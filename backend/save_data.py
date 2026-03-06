#!/bin/python3.12

import os
from dotenv import load_dotenv
import paho.mqtt.client as mqtt
from influxdb_client_3 import InfluxDBClient3, Point
import json

load_dotenv()

MQTT_BROKER = os.getenv("MQTT_BROKER")
MQTT_PORT = int(os.getenv("MQTT_PORT"))
MQTT_TOPIC = os.getenv("MQTT_TOPIC")

INFLUX_HOST = os.getenv("INFLUX_HOST")
INFLUX_TOKEN = os.getenv("INFLUX_TOKEN")
INFLUX_DB = os.getenv("INFLUX_DB")

influx_client = InfluxDBClient3(token=INFLUX_TOKEN, host=INFLUX_HOST, database=INFLUX_DB)

def update_live_status(payload, measurement):
    """Actualizează doar fișierul JSON cu ultima valoare citită, fără alerte."""
    p_val = payload.get('p') or payload.get('active_power')

    status_data = {
        "value": round(float(p_val), 2) if p_val else 0,
        "source": measurement
    }
    with open("live_status.json", "w") as f:
        json.dump(status_data, f)

def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        print("Conectat la Broker. Datele curg spre InfluxDB...")
        client.subscribe(MQTT_TOPIC)

def on_message(client, userdata, msg):
    try:
        topic = msg.topic
        payload = json.loads(msg.payload.decode())

        if "PAC4200" in topic: measurement = "centrala_PAC4200"
        elif "MA400" in topic: measurement = "centrala_MA400"
        elif "UMG96RM" in topic: measurement = "centrala_UMG96RM"
        elif "powermeter" in topic: measurement = "powermeter_general"
        else: return
    
        update_live_status(payload, measurement)

        clean_topic = topic.strip("/").replace("/", "_")
        point = Point(measurement).tag("topic", clean_topic)

        for key, value in payload.items():
            clean_key = key.replace(" ", "_")
            if isinstance(value, (int, float)):
                point.field(clean_key, float(value))
            elif isinstance(value, bool):
                point.field(clean_key, value)
            elif value is not None:
                point.field(clean_key, str(value))

        influx_client.write(point)
        print(f" [{measurement}] Date salvate.")

    except Exception as e:
        print(f" Eroare procesare: {e}")

mqtt_client = mqtt.Client(callback_api_version=mqtt.CallbackAPIVersion.VERSION2)
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message

mqtt_client.connect(MQTT_BROKER, MQTT_PORT, 60)
mqtt_client.loop_forever()