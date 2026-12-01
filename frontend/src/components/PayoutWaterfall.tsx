import { formatCurrency } from '../lib/format';
import { motion } from 'motion/react';

export function PayoutWaterfall({ breakdown }: { breakdown: any }) {
  if (!breakdown) return null;

  const steps = [
    { label: 'Total billed', amount: breakdown.billed, color: 'bg-moss' },
    { label: 'Exclusions', amount: -breakdown.exclusions, color: 'bg-vermilion' },
    { label: 'Copay deducted', amount: -breakdown.copay_amount, color: 'bg-amber' },
    { label: 'Limit cap reduction', amount: -breakdown.limit_reduction, color: 'bg-amber' },
    { label: 'Final payout', amount: breakdown.payout, color: 'bg-pine', isFinal: true }
    // A deduction of zero is noise; a payout of zero is the verdict.
  ].filter(s => s.isFinal || s.amount !== 0);

  const maxAmount = Math.max(...steps.map(s => Math.abs(s.amount)));

  return (
    <div className="space-y-3 font-mono text-sm">
      {steps.map((step, idx) => (
        <motion.div
          key={step.label}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: idx * 0.05 }}
          className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4"
        >
          <div className="flex justify-between items-baseline sm:w-36 sm:shrink-0 sm:text-right">
            <span className="font-sans text-ink-soft text-xs sm:text-sm">{step.label}</span>
            <span className={`sm:hidden tabular-nums font-medium ${step.amount < 0 ? 'text-vermilion' : 'text-ink'}`}>
              {step.amount > 0 && !step.isFinal ? '+' : ''}{formatCurrency(step.amount)}
            </span>
          </div>
          <div className="flex-1 h-5 sm:h-6 bg-rule/30 rounded-md overflow-hidden relative">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: Math.max(0.02, Math.abs(step.amount) / maxAmount) }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: idx * 0.05 + 0.05 }}
              style={{ transformOrigin: 'left' }}
              className={`h-full w-full ${step.color}`}
            />
          </div>
          <div className={`hidden sm:block w-32 shrink-0 text-right tabular-nums font-medium ${step.amount < 0 ? 'text-vermilion' : 'text-ink'}`}>
            {step.amount > 0 && !step.isFinal ? '+' : ''}{formatCurrency(step.amount)}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
