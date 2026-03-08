import { useState, useEffect } from 'react';
import type { PowerMeterReading } from '@/lib/mockData';

export function useMeasurements() {
  const [data, setData] = useState<PowerMeterReading[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMeasurements = async () => {
    try {
      // Chemăm adresa deschisă de main.py
      const response = await fetch('http://127.0.0.1:8000/api/measurements');
      const result = await response.json();
      
      if (Array.isArray(result)) {
        setData(result);
      }
    } catch (error) {
      console.error("Eroare la comunicarea cu FastAPI:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeasurements();
    const interval = setInterval(fetchMeasurements, 5000); // Refresh automat
    return () => clearInterval(interval);
  }, []);

  return { data, loading, latest: data.length > 0 ? data[data.length - 1] : null };
}