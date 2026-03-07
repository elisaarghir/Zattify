import pandas as pd
from influxdb_client_3 import InfluxDBClient3

load_dotenv()

HOST = os.getenv("INFLUX_HOST", "http://localhost:8181")
TOKEN = os.getenv("INFLUX_TOKEN")

DB_POWER = "alerts_power"
DB_QUALITY = "alerts_quality"

client = InfluxDBClient3(host=HOST, token=TOKEN)


def read_database(database):
    query = 'SELECT * FROM "history_logs"'
    try:
        table = client.query(query=query, language="sql", database=database)
        df = table.to_pandas()
        return df

    except Exception as e:
        print(f"Eroare citire {database}: {e}")
        return pd.DataFrame()


def generate_financial_report():
    print("Colectez incidente din baze...")

    df_power = read_database(DB_POWER)
    df_quality = read_database(DB_QUALITY)

    df = pd.concat([df_power, df_quality], ignore_index=True)

    if df.empty:
        print("Nu există incidente.")
        return

    df["cost_estimat_ron"] = ((df["durata_secunde"] / 60) * 15).round(2)

    df = df.drop(columns=["id", "source_database", "time"], errors="ignore")

    if "ora_start" in df.columns:
        df = df.sort_values("ora_start")

    file_name = "raport_incidente_total.csv"

    df.to_csv(file_name, index=False)

    print(f"CSV generat: {file_name}")
    print(f"Incidente totale: {len(df)}")


if __name__ == "__main__":
    generate_financial_report()
