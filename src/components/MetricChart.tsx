import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { PowerMeterReading } from '@/lib/mockData';

interface MetricChartProps {
  data: PowerMeterReading[];
  metricKey: keyof Omit<PowerMeterReading, 'powermeter_id' | 'timestamp'>;
  label: string;
  unit: string;
  color: string;
}

const MetricChart = ({ data, metricKey, label, unit, color }: MetricChartProps) => {
  const chartData = useMemo(() => {
    return data.map(d => ({
      time: new Date(d.timestamp).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      value: d[metricKey] as number,
    }));
  }, [data, metricKey]);

  return (
    <div className="gradient-card rounded-lg border border-border p-4">
      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
        {label} {unit && <span className="text-xs">({unit})</span>}
      </h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${metricKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 18%)" />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 10, fill: 'hsl(215, 15%, 55%)' }}
              tickLine={false}
              axisLine={{ stroke: 'hsl(220, 14%, 18%)' }}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'hsl(215, 15%, 55%)' }}
              tickLine={false}
              axisLine={{ stroke: 'hsl(220, 14%, 18%)' }}
              domain={['auto', 'auto']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(220, 18%, 12%)',
                border: '1px solid hsl(220, 14%, 22%)',
                borderRadius: '6px',
                fontSize: '12px',
                color: 'hsl(210, 20%, 92%)',
              }}
              labelStyle={{ color: 'hsl(215, 15%, 55%)' }}
              formatter={(value: number) => [`${value} ${unit}`, label]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#grad-${metricKey})`}
              dot={false}
              animationDuration={500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default MetricChart;
