import * as XLSX from 'xlsx';
import type { PowerMeterReading } from './mockData';
import { METRIC_CONFIG } from './mockData';

export function exportToCSV(data: PowerMeterReading[], filename: string = 'powermeter_data') {
  const headers = ['Timestamp', 'Meter ID', ...Object.values(METRIC_CONFIG).map(m => `${m.label} (${m.unit})`)];
  const rows = data.map(r => [
    r.timestamp,
    r.powermeter_id,
    r.voltage_rms, r.current_rms, r.frequency,
    r.active_power, r.reactive_power, r.apparent_power,
    r.cos_phi, r.thd_u, r.thd_i,
    r.volt_fft_frequency, r.curr_fft_frequency,
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  downloadFile(csvContent, `${filename}.csv`, 'text/csv');
}

export function exportToExcel(data: PowerMeterReading[], filename: string = 'powermeter_data') {
  const headers = ['Timestamp', 'Meter ID', ...Object.values(METRIC_CONFIG).map(m => `${m.label} (${m.unit})`)];
  const rows = data.map(r => [
    r.timestamp,
    r.powermeter_id,
    r.voltage_rms, r.current_rms, r.frequency,
    r.active_power, r.reactive_power, r.apparent_power,
    r.cos_phi, r.thd_u, r.thd_i,
    r.volt_fft_frequency, r.curr_fft_frequency,
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Power Data');
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
