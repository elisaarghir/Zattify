<div align="center">

# Zattify

</div>


## About

Zattify is a green-tech IoT platform that monitors energy consumption and injection in real time. It targets the growing problem of grid imbalance caused by prosumers — households that both consume and produce energy from renewables — injecting excess power back into the grid without visibility or control.

The platform collects smart meter data via **MQTT**, stores it in **InfluxDB**, and exposes it through a **FastAPI** backend to a **React** dashboard, enabling real-time visualization, analytics, and anomaly detection.

> Validated through customer interviews, UX research, and collaboration with **PPC** for real-world energy distribution context.

---

## Features

- Real-time data pipeline via MQTT-based ingestion from smart meters
- Time-series storage in InfluxDB, optimized for high-frequency energy data
- Anomaly detection with alerts for abnormal consumption or injection patterns
- Live React dashboard with real-time energy visualization
- Prosumer analytics — track both energy consumption and grid injection per user

---

## Architecture

```
Smart Meter / IoT Device
        │
        │  MQTT
        ▼
   [Backend – FastAPI + Python]
        │
        ├──▶ InfluxDB  (time-series energy data)
        │
        └──▶ REST API / WebSocket
                    │
                    ▼
        [Frontend – React + TypeScript]
          Real-time dashboard & alerts
```

---

## Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| Python | Core backend language |
| FastAPI | REST API & WebSocket server |
| MQTT (paho-mqtt) | IoT messaging protocol for smart meter ingestion |
| InfluxDB | Time-series database for energy metrics |

### Frontend
| Technology | Purpose |
|---|---|
| TypeScript | Primary frontend language |
| React | Real-time energy dashboard UI |
| Vite | Dev server & build tool |

---

## Project Structure

```
Zattify/
├── backend/
│   └── main.py       # FastAPI app · MQTT client · InfluxDB integration
├── frontend/
│   ├── src/          # React + TypeScript components
│   └── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

- Python 3.9+
- Node.js 18+
- InfluxDB instance (local or remote)
- MQTT broker (e.g. [Mosquitto](https://mosquitto.org/))

### Run locally

```bash
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Navigate to backend folder & turn on main.py
cd backend/
python3 main.py

# Step 4: Navigate to frontend folder
cd frontend/

# Step 5: Install the necessary dependencies.
npm i

# Step 6: Start the development server with auto-reloading and an instant preview.
npm run dev
```
