import { useState, useCallback } from 'react';
import { Activity, Zap } from 'lucide-react';
import MetricCard from '@/components/MetricCard';
import MetricChartSelector from '@/components/MetricChartSelector';
import AlarmPanel from '@/components/AlarmPanel';
import ExportMenu from '@/components/ExportMenu';
import { useMeasurements } from '@/hooks/use-measurements';
import { METRIC_CONFIG, generateAlarms } from '@/lib/mockData';
import type { PowerMeterReading, Alarm } from '@/lib/mockData';

const metricKeys = Object.keys(METRIC_CONFIG) as Array<keyof typeof METRIC_CONFIG>;

const Index = () => {
  const { data, loading, latest } = useMeasurements();
  const [alarms, setAlarms] = useState<Alarm[]>(() => generateAlarms());

  const handleAcknowledge = useCallback((id: string) => {
    setAlarms(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  }, []);

  if (loading && data.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <Activity className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-sm font-medium">Conectare la InfluxDB...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-primary/10 glow-primary">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground tracking-tight">Smart Power Meter</h1>
              <p className="text-xs text-muted-foreground">Meter #{latest?.powermeter_id ?? 'N/A'} · Monitorizare InfluxDB</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-success">
              <Activity className="h-3.5 w-3.5 animate-pulse-glow" />
              <span className="font-medium">Live — Sursă Reală</span>
            </div>
            <ExportMenu data={data} />
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-6 space-y-6">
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

        <section>
          <AlarmPanel alarms={alarms} onAcknowledge={handleAcknowledge} />
        </section>

        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Analiză Trend Date Reale</h2>
          <MetricChartSelector data={data} />
        </section>
      </main>
    </div>
  );
};

export default Index;