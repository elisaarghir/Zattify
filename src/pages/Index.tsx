import { useState, useEffect, useCallback } from 'react';
import { Activity, Zap } from 'lucide-react';
import MetricCard from '@/components/MetricCard';
import MetricChartSelector from '@/components/MetricChartSelector';
import AlarmPanel from '@/components/AlarmPanel';
import ExportMenu from '@/components/ExportMenu';
import { generateHistoricalData, generateReading, generateAlarms, METRIC_CONFIG } from '@/lib/mockData';
import type { PowerMeterReading, Alarm } from '@/lib/mockData';

const metricKeys = Object.keys(METRIC_CONFIG) as Array<keyof typeof METRIC_CONFIG>;

const Index = () => {
  const [data, setData] = useState<PowerMeterReading[]>(() => generateHistoricalData(100));
  const [alarms, setAlarms] = useState<Alarm[]>(() => generateAlarms());

  // Simulate 5-second data ingestion
  useEffect(() => {
    const interval = setInterval(() => {
      setData(prev => {
        const newReading = generateReading(new Date());
        const updated = [...prev, newReading];
        return updated.length > 200 ? updated.slice(-200) : updated;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const latest = data[data.length - 1];

  const handleAcknowledge = useCallback((id: string) => {
    setAlarms(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-primary/10 glow-primary">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground tracking-tight">Smart Power Meter</h1>
              <p className="text-xs text-muted-foreground">Meter #{latest?.powermeter_id} · Real-time monitoring</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-success">
              <Activity className="h-3.5 w-3.5 animate-pulse-glow" />
              <span className="font-medium">Live — 5s interval</span>
            </div>
            <ExportMenu data={data} />
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-6 space-y-6">
        {/* Metric Cards Grid */}
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {metricKeys.map(key => {
              const config = METRIC_CONFIG[key];
              return (
                <MetricCard
                  key={key}
                  label={config.label}
                  value={latest?.[key as keyof PowerMeterReading] as number ?? 0}
                  unit={config.unit}
                  decimals={config.decimals}
                  color={config.color}
                />
              );
            })}
          </div>
        </section>

        {/* Alarms */}
        <section>
          <AlarmPanel alarms={alarms} onAcknowledge={handleAcknowledge} />
        </section>

        {/* Charts */}
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Trend Analysis</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {metricKeys.map(key => {
              const config = METRIC_CONFIG[key];
              return (
                <MetricChart
                  key={key}
                  data={data}
                  metricKey={key as keyof Omit<PowerMeterReading, 'powermeter_id' | 'timestamp'>}
                  label={config.label}
                  unit={config.unit}
                  color={config.color}
                />
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Index;
