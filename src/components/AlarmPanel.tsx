import { AlertTriangle, Bell, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Alarm } from '@/lib/mockData';

interface AlarmPanelProps {
  alarms: Alarm[];
  onAcknowledge: (id: string) => void;
}

const AlarmPanel = ({ alarms, onAcknowledge }: AlarmPanelProps) => {
  const unacknowledged = alarms.filter(a => !a.acknowledged).length;

  return (
    <div className="gradient-card rounded-lg border border-border p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-warning" />
          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">Alarm Notifications</h3>
        </div>
        {unacknowledged > 0 && (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-destructive text-destructive-foreground animate-pulse-glow">
            {unacknowledged} active
          </span>
        )}
      </div>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        <AnimatePresence>
          {alarms.map(alarm => (
            <motion.div
              key={alarm.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className={`flex items-start gap-3 p-3 rounded-md border ${
                alarm.acknowledged
                  ? 'border-border bg-secondary/30'
                  : alarm.severity === 'critical'
                  ? 'border-destructive/40 bg-destructive/5 glow-warning'
                  : 'border-warning/30 bg-warning/5'
              }`}
            >
              <AlertTriangle
                className={`h-4 w-4 mt-0.5 flex-shrink-0 ${
                  alarm.severity === 'critical' ? 'text-destructive' : 'text-warning'
                } ${!alarm.acknowledged ? 'animate-pulse-glow' : ''}`}
              />
              <div className="flex-1 min-w-0">
                <p className={`text-xs ${alarm.acknowledged ? 'text-muted-foreground' : 'text-foreground'}`}>
                  {alarm.message}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground font-mono">
                    {new Date(alarm.timestamp).toLocaleTimeString()}
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">
                    Val: {alarm.value} / Thr: {alarm.threshold}
                  </span>
                </div>
              </div>
              {!alarm.acknowledged && (
                <button
                  onClick={() => onAcknowledge(alarm.id)}
                  className="flex-shrink-0 p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                  title="Acknowledge"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AlarmPanel;
