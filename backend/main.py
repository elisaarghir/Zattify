import os
import json
import asyncio
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from influxdb_client_3 import InfluxDBClient3
from dotenv import load_dotenv
from spikes import check_logic

load_dotenv()

app = FastAPI()

# ── WebSocket connection manager ──────────────────────────────────────
class ConnectionManager:
    """Manages all active WebSocket connections."""
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        """Send a JSON message to every connected client."""
        dead = []
        for conn in self.active_connections:
            try:
                await conn.send_json(message)
            except Exception:
                dead.append(conn)
        for conn in dead:
            self.disconnect(conn)

manager = ConnectionManager()

# ── CORS ──────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── InfluxDB client ──────────────────────────────────────────────────
client = InfluxDBClient3(
    token=os.getenv("INFLUX_TOKEN"),
    host=os.getenv("INFLUX_HOST"),
    database=os.getenv("INFLUX_DB")
)

# ── Helpers ───────────────────────────────────────────────────────────
def _query_latest_measurements():
    """Query the last 100 rows and return them as a list of dicts."""
    query = 'SELECT * FROM "powermeter_general" ORDER BY time DESC LIMIT 100'
    table = client.query(query=query, language="sql")
    df = table.to_pandas()

    if df.empty:
        return []

    df = df.iloc[::-1]

    results = []
    for _, row in df.iterrows():
        results.append({
            "powermeter_id": int(row.get('id', 1)),
            "voltage_rms": float(row.get('v', 0)),
            "current_rms": float(row.get('i', 0)),
            "frequency": float(row.get('f', 0)),
            "active_power": float(row.get('p', 0)),
            "reactive_power": float(row.get('q', 0)),
            "apparent_power": float(row.get('s', 0)),
            "cos_phi": float(row.get('pf', 0)),
            "thd_u": float(row.get('tu', 0)),
            "thd_i": float(row.get('ti', 0)),
            "timestamp": row['time'].isoformat()
        })
    return results

# ── REST endpoint (kept for initial load / fallback) ─────────────────
@app.get("/api/measurements")
async def get_measurements():
    try:
        return _query_latest_measurements()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ── WebSocket endpoint ────────────────────────────────────────────────
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    print(f"[WS] Client connected. Total: {len(manager.active_connections)}")

    try:
        # Send the initial snapshot so the client doesn't start empty
        try:
            initial = _query_latest_measurements()
            await websocket.send_json({"type": "measurements", "data": initial})
        except Exception as e:
            print(f"[WS] Error sending initial data: {e}")

        # Keep the connection alive — listen for pings / client messages
        while True:
            data = await websocket.receive_text()
            # Clients can send "ping" to keep alive
            if data == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        print(f"[WS] Client disconnected. Total: {len(manager.active_connections)}")
    except Exception:
        manager.disconnect(websocket)

# ── Background task: poll InfluxDB & run spike detection ──────────────
@app.on_event("startup")
async def start_background_poller():
    asyncio.create_task(_poll_and_broadcast())

async def _poll_and_broadcast():
    """Continuously checks for new data and broadcasts to WebSocket clients."""
    last_ts = None
    while True:
        try:
            measurements = _query_latest_measurements()
            if measurements:
                newest_ts = measurements[-1]["timestamp"]
                # Only broadcast when new data appears
                if newest_ts != last_ts:
                    last_ts = newest_ts
                    await manager.broadcast({"type": "measurements", "data": measurements})

                    # Run spike detection and broadcast any alarms
                    alarms = check_logic()
                    if alarms:
                        await manager.broadcast({"type": "alarms", "data": alarms})
        except Exception as e:
            print(f"[Poller] Error: {e}")

        await asyncio.sleep(2)  # Check every 2 seconds

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)