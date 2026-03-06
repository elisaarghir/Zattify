import { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { PowerMeterReading } from '@/lib/mockData';
import { METRIC_CONFIG } from '@/lib/mockData';

const metricKeys = Object.keys(METRIC_CONFIG);

interface MetricChartSelectorProps {
  data: PowerMeterReading[];
}

const MetricChartSelector = ({ data }: MetricChartSelectorProps) => {
  const [selected, setSelected] = useState(metricKeys[0]);
  const config = METRIC_CONFIG[selected];

  const chartData = useMemo(() => {
    return data.map(d => ({
      time: new Date(d.timestamp).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      value: d[selected as keyof PowerMeterReading] as number,
    }));
  }, [data, selected]);

  return (
    <div className="gradient-card rounded-lg border border-border p-5">
      <div className="flex flex-wrap gap-1.5 mb-5">
        {metricKeys.map(key => {
          const m = METRIC_CONFIG[key];
          const isActive = key === selected;
          return (
            <button
              key={key}
              onClick={() => setSelected(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 border ${
                isActive
                  ? 'bg-primary/15 border-primary/40 text-primary glow-primary'
                  : 'bg-secondary/50 border-border text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <h3 className="text-sm font-semibold text-foreground mb-1">
        {config.label} {config.unit && <span className="text-muted-foreground font-normal">({config.unit})</span>}
      </h3>

      <div className="h-72 mt-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={config.color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={config.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 18%)" />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'hsl(215, 15%, 55%)' }} tickLine={false} axisLine={{ stroke: 'hsl(220, 14%, 18%)' }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10, fill: 'hsl(215, 15%, 55%)' }} tickLine={false} axisLine={{ stroke: 'hsl(220, 14%, 18%)' }} domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{ backgroundColor: 'hsl(220, 18%, 12%)', border: '1px solid hsl(220, 14%, 22%)', borderRadius: '6px', fontSize: '12px', color: 'hsl(210, 20%, 92%)' }}
              labelStyle={{ color: 'hsl(215, 15%, 55%)' }}
              formatter={(value: number) => [`${value} ${config.unit}`, config.label]}
            />
            <Area type="monotone" dataKey="value" stroke={config.color} strokeWidth={2} fill="url(#chart-grad)" dot={false} animationDuration={400} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default MetricChartSelector;
