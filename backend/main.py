import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from influxdb_client_3 import InfluxDBClient3
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

#permite accesul la frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = InfluxDBClient3(
    token=os.getenv("INFLUX_TOKEN"),
    host=os.getenv("INFLUX_HOST"),
    database=os.getenv("INFLUX_DB")
)

@app.get("/api/measurements")
async def get_measurements():
    query = 'SELECT * FROM "powermeter_general" ORDER BY time DESC LIMIT 100'
    
    try:
        table = client.query(query=query, language="sql")
        df = table.to_pandas()
        
        #daca nu exista date, returneaza lista goala
        if df.empty:
            return []
        
        #ia datele in ordinea corecta (influxDB le salveaza de la cel mai recent la cel mai vechi)
        df = df.iloc[::-1]

        results = []
        #face traducerea in numele respective, deoarece datele din poermeter_general sunt transmise cu nume scurte
        for _, row in df.iterrows():
            results.append({
                "powermeter_id": int(row.get('id', 1)),
                "voltage_rms": float(row.get('v', 0)),        # v -> voltage_rms
                "current_rms": float(row.get('i', 0)),        # i -> current_rms
                "frequency": float(row.get('f', 0)),          # f -> frequency
                "active_power": float(row.get('p', 0)),       # p -> active_power
                "reactive_power": float(row.get('q', 0)),     # q -> reactive_power
                "apparent_power": float(row.get('s', 0)),     # s -> apparent_power
                "cos_phi": float(row.get('pf', 0)),           # pf -> cos_phi
                "thd_u": float(row.get('tu', 0)),             # tu -> thd_u
                "thd_i": float(row.get('ti', 0)),             # ti -> thd_i
                "timestamp": row['time'].isoformat()
            })
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)