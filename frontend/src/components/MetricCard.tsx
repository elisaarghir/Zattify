import { motion } from 'framer-motion';

interface MetricCardProps {
  label: string;
  value: number;
  unit: string;
  decimals: number;
  color: string;
}

const MetricCard = ({ label, value, unit, decimals, color }: MetricCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="gradient-card rounded-lg border border-border p-4 hover:glow-primary transition-shadow duration-300"
    >
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">{label}</p>
      <div className="flex items-baseline gap-1.5">
        <span className="metric-value" style={{ color }}>{value.toFixed(decimals)}</span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>
    </motion.div>
  );
};

export default MetricCard;
