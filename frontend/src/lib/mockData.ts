export interface PowerMeterReading {
  powermeter_id: number;
  voltage_rms: number;
  current_rms: number;
  frequency: number;
  active_power: number;
  reactive_power: number;
  apparent_power: number;
  cos_phi: number;
  thd_u: number;
  thd_i: number;
  volt_fft_frequency: number;
  curr_fft_frequency: number;
  timestamp: string;
}

export interface Alarm {
  id: string;
  type: 'voltage_spike' | 'voltage_drop' | 'frequency_deviation' | 'thd_high';
  message: string;
  value: number;
  threshold: number;
  timestamp: string;
  acknowledged: boolean;
  severity: 'warning' | 'critical';
}

export const METRIC_CONFIG: Record<string, { label: string; unit: string; color: string; decimals: number }> = {
  voltage_rms: { label: 'Voltage RMS', unit: 'V', color: 'hsl(185, 70%, 50%)', decimals: 2 },
  current_rms: { label: 'Current RMS', unit: 'A', color: 'hsl(142, 60%, 45%)', decimals: 3 },
  frequency: { label: 'Frequency', unit: 'Hz', color: 'hsl(280, 60%, 55%)', decimals: 2 },
  active_power: { label: 'Active Power', unit: 'W', color: 'hsl(38, 92%, 55%)', decimals: 2 },
  reactive_power: { label: 'Reactive Power', unit: 'VAR', color: 'hsl(0, 72%, 55%)', decimals: 2 },
  apparent_power: { label: 'Apparent Power', unit: 'VA', color: 'hsl(200, 70%, 50%)', decimals: 2 },
  cos_phi: { label: 'Power Factor (cos φ)', unit: '', color: 'hsl(160, 60%, 50%)', decimals: 3 },
  thd_u: { label: 'THD Voltage', unit: '%', color: 'hsl(320, 60%, 55%)', decimals: 1 },
  thd_i: { label: 'THD Current', unit: '%', color: 'hsl(30, 80%, 55%)', decimals: 1 },
  volt_fft_frequency: { label: 'Voltage FFT Freq', unit: 'Hz', color: 'hsl(210, 70%, 55%)', decimals: 0 },
  curr_fft_frequency: { label: 'Current FFT Freq', unit: 'Hz', color: 'hsl(260, 60%, 55%)', decimals: 0 },
};

function randomBetween(min: number, max: number, decimals: number): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

export function generateReading(timestamp: Date): PowerMeterReading {
  return {
    powermeter_id: 2,
    voltage_rms: randomBetween(228, 236, 2),
    current_rms: randomBetween(0.3, 0.6, 3),
    frequency: randomBetween(49.9, 50.1, 2),
    active_power: randomBetween(0.05, 0.2, 2),
    reactive_power: randomBetween(0.005, 0.03, 3),
    apparent_power: randomBetween(0.08, 0.22, 2),
    cos_phi: randomBetween(0.98, 1.0, 3),
    thd_u: randomBetween(2.5, 5.0, 1),
    thd_i: randomBetween(3.0, 6.0, 1),
    volt_fft_frequency: 0,
    curr_fft_frequency: 0,
    timestamp: timestamp.toISOString(),
  };
}

export function generateHistoricalData(count: number = 100): PowerMeterReading[] {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => {
    const ts = new Date(now - (count - i) * 5000);
    return generateReading(ts);
  });
}

export function generateAlarms(): Alarm[] {
  const now = Date.now();
  return [
    {
      id: '1',
      type: 'voltage_spike',
      message: 'Voltage spike detected on Meter #2 — exceeded 240V threshold',
      value: 248.7,
      threshold: 240,
      timestamp: new Date(now - 120000).toISOString(),
      acknowledged: false,
      severity: 'critical',
    },
    {
      id: '2',
      type: 'thd_high',
      message: 'THD Voltage above 5% on Meter #2',
      value: 5.3,
      threshold: 5.0,
      timestamp: new Date(now - 300000).toISOString(),
      acknowledged: false,
      severity: 'warning',
    },
    {
      id: '3',
      type: 'voltage_spike',
      message: 'Voltage spike detected on Meter #2 — exceeded 240V threshold',
      value: 243.1,
      threshold: 240,
      timestamp: new Date(now - 900000).toISOString(),
      acknowledged: true,
      severity: 'warning',
    },
    {
      id: '4',
      type: 'frequency_deviation',
      message: 'Frequency deviation detected — below 49.8 Hz',
      value: 49.72,
      threshold: 49.8,
      timestamp: new Date(now - 1800000).toISOString(),
      acknowledged: true,
      severity: 'warning',
    },
  ];
}
