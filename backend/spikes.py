import os
import time
import pandas as pd
from influxdb_client_3 import InfluxDBClient3, Point
from datetime import datetime, timezone
from dotenv import load_dotenv

load_dotenv()

HOST = os.getenv("INFLUX_HOST", "http://localhost:8181")
TOKEN = os.getenv("INFLUX_TOKEN")

DB_BRUT = 'project_IL'
DB_ACTIVE = 'active_monitor'
BUCKET_POWER = 'alerts_power'
BUCKET_QUALITY = 'alerts_quality'

PRAG_SUS_KW = 111.4
PRAG_JOS_KW = 105.0
PRAG_PF = 0.90
PRAG_THD = 20.0

client = InfluxDBClient3(host=HOST, token=TOKEN)

stare_incident = {
    "OVERSHOOT": {"activ": False, "start": None, "id": None},
    "UNDERSHOOT": {"activ": False, "start": None, "id": None},
    "LOW_PF": {"activ": False, "start": None, "id": None},
    "HIGH_THD": {"activ": False, "start": None, "id": None}
}

def handle_event(event_type, current_val, is_critical):
    """Gestioneaza logica de detectie, stocare activa si mutare in istoric.
    Returns an alarm dict if a new incident starts, or a resolved dict if it ends, else None."""
    state = stare_incident[event_type]
    alarm = None

    target_history_bucket = BUCKET_POWER if event_type in ["OVERSHOOT", "UNDERSHOOT"] else BUCKET_QUALITY

    if is_critical and not state["activ"]:
        state["activ"] = True
        state["start"] = datetime.now(timezone.utc)
        state["id"] = f"{event_type}_{int(time.time())}"

        print(f"[START {event_type}] Valoare critica: {round(current_val, 4)}")

        p = Point("live_status") \
            .tag("id", state["id"]) \
            .tag("tip", event_type) \
            .field("valoare_detectata", float(current_val)) \
            .field("status", "ACTIVE")
        client.write(record=p, database=DB_ACTIVE)

        severity = "critical" if event_type in ["OVERSHOOT", "UNDERSHOOT"] else "warning"
        thresholds = {
            "OVERSHOOT": PRAG_SUS_KW,
            "UNDERSHOOT": PRAG_JOS_KW,
            "LOW_PF": PRAG_PF,
            "HIGH_THD": PRAG_THD,
        }
        messages = {
            "OVERSHOOT": f"Active power overshoot — exceeded {PRAG_SUS_KW} kW",
            "UNDERSHOOT": f"Active power undershoot — below {PRAG_JOS_KW} kW",
            "LOW_PF": f"Low power factor — below {PRAG_PF}",
            "HIGH_THD": f"High THD — above {PRAG_THD}%",
        }
        alarm = {
            "id": state["id"],
            "type": event_type,
            "status": "ACTIVE",
            "severity": severity,
            "message": messages[event_type],
            "value": round(current_val, 4),
            "threshold": thresholds[event_type],
            "timestamp": state["start"].isoformat(),
        }

    elif not is_critical and state["activ"]:
        ora_final = datetime.now(timezone.utc)
        durata = (ora_final - state["start"]).total_seconds()

        print(f"[FINAL {event_type}] Durata: {round(durata, 2)}s. Arhivare in {target_history_bucket}")

        p_past = Point("history_logs") \
            .tag("id", state["id"]) \
            .tag("tip", event_type) \
            .field("durata_secunde", float(durata)) \
            .field("valoare_medie_incident", float(current_val)) \
            .field("ora_start", str(state["start"])) \
            .field("ora_final", str(ora_final))
        client.write(record=p_past, database=target_history_bucket)

        p_clear = Point("live_status").tag("id", state["id"]).field("status", "RESOLVED")
        client.write(record=p_clear, database=DB_ACTIVE)

        alarm = {
            "id": state["id"],
            "type": event_type,
            "status": "RESOLVED",
            "timestamp": ora_final.isoformat(),
            "duration": round(durata, 2),
        }

        state["activ"] = False

    return alarm

def check_logic():
    """Runs spike detection logic. Returns a list of alarm events (may be empty)."""
    alarms = []
    query = 'SELECT time, p, pf, ti FROM "powermeter_general" WHERE time >= now() - interval \'10 seconds\' ORDER BY time ASC'

    try:
        table = client.query(query=query, language="sql", database=DB_BRUT)
        df = table.to_pandas()

        if df.empty:
            print("[Sistem Offline] Nu vin date noi de la MQTT în ultimele 30 secunde.")
            return alarms

        ultima_citire = pd.to_datetime(df['time']).iloc[-1]
        if ultima_citire.tzinfo is None:
            ultima_citire = ultima_citire.replace(tzinfo=timezone.utc)
        acum_utc = datetime.now(timezone.utc)
        diferenta = (acum_utc - ultima_citire).total_seconds()

        if diferenta > 7:
            avg_p, avg_pf, avg_thd = 0, 1.0, 0
        else:
            df.set_index(pd.to_datetime(df['time']), inplace=True)
            avg_p = df['p'].rolling('5s').mean().iloc[-1]
            avg_pf = df['pf'].rolling('5s').mean().iloc[-1] if 'pf' in df.columns else 1.0
            avg_thd = df['ti'].rolling('5s').mean().iloc[-1] if 'ti' in df.columns else 0.0

        for event_type, is_critical in [
            ("OVERSHOOT", avg_p > PRAG_SUS_KW),
            ("UNDERSHOOT", avg_p < PRAG_JOS_KW and avg_p > 0.1),
            ("LOW_PF", avg_pf < PRAG_PF),
            ("HIGH_THD", avg_thd > PRAG_THD),
        ]:
            result = handle_event(event_type, locals().get('avg_p', 0) if event_type in ["OVERSHOOT", "UNDERSHOOT"] else (avg_pf if event_type == "LOW_PF" else avg_thd), is_critical)
            if result:
                alarms.append(result)

        status_text = "LIVE" if diferenta <= 20 else "OFFLINE"
        print(f"[{status_text}] P: {round(avg_p, 2)} kW | Lag real: {round(diferenta, 1)}s")

    except Exception as e:
        print(f"Eroare in check_logic: {e}")

    return alarms

if __name__ == "__main__":
    print("Sistem de Analiza B2B activ (Multi-Bucket mode)")
    while True:
        check_logic()
        time.sleep(5)
