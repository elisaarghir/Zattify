import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { exportToCSV, exportToExcel } from '@/lib/exportData';
import type { PowerMeterReading } from '@/lib/mockData';

interface ExportMenuProps {
  data: PowerMeterReading[];
}

const ExportMenu = ({ data }: ExportMenuProps) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 rounded-md border border-border bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors text-sm font-medium"
      >
        <Download className="h-4 w-4" />
        Export Data
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 z-50 w-48 rounded-md border border-border bg-card shadow-lg">
            <button
              onClick={() => { exportToCSV(data); setOpen(false); }}
              className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-card-foreground hover:bg-secondary transition-colors rounded-t-md"
            >
              <FileText className="h-4 w-4 text-primary" />
              Export as CSV
            </button>
            <button
              onClick={() => { exportToExcel(data); setOpen(false); }}
              className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-card-foreground hover:bg-secondary transition-colors rounded-b-md"
            >
              <FileSpreadsheet className="h-4 w-4 text-success" />
              Export as Excel
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ExportMenu;
