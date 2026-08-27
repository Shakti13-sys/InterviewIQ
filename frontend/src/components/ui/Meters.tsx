import { motion } from 'framer-motion';
import { Gauge, Signal } from 'lucide-react';

export function ConfidenceMeter({ score, compact = false }: { score: number; compact?: boolean }) {
  const color = score >= 75 ? '#6EE7B7' : score >= 55 ? '#19B8B5' : score >= 40 ? '#FBBF24' : '#EF4444';
  const label = score >= 75 ? 'High' : score >= 55 ? 'Moderate' : score >= 40 ? 'Variable' : 'Low';

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <Signal className="h-3.5 w-3.5 text-[var(--c-text-3)]" />
        <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-[var(--c-hover-overlay-strong)]">
          <motion.div
            className="h-full rounded-full"
            style={{ background: color }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
        <span className="text-xs font-mono tabular-nums text-[var(--c-text)] w-8 text-right">{score}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gauge className="h-3.5 w-3.5 text-[#19B8B5]" />
          <span className="label-mono">Confidence</span>
        </div>
        <span className="text-xs font-medium" style={{ color }}>{label}</span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-[var(--c-hover-overlay-strong)]">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color, boxShadow: `0 0 8px ${color}40` }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-[var(--c-text-muted)]">
        <span>0</span>
        <span className="text-[var(--c-text)] text-sm font-semibold tabular-nums">{score}</span>
        <span>100</span>
      </div>
    </div>
  );
}

export function DifficultyIndicator({ level, compact = false }: { level: number; compact?: boolean }) {
  const levels = [1, 2, 3, 4, 5];
  const label = level <= 1 ? 'Easy' : level <= 2 ? 'Moderate' : level <= 3 ? 'Challenging' : level <= 4 ? 'Hard' : 'Expert';
  const color = level <= 2 ? '#6EE7B7' : level <= 3 ? '#19B8B5' : level <= 4 ? '#FBBF24' : '#EF4444';

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-mono text-[var(--c-text-3)]">LVL</span>
        <div className="flex gap-0.5">
          {levels.map((l) => (
            <div
              key={l}
              className="h-2 w-0.5 rounded-full"
              style={{ background: l <= level ? color : 'var(--c-hover-overlay-strong)' }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="label-mono">Adaptive Difficulty</span>
        <span className="text-xs font-medium" style={{ color }}>{label}</span>
      </div>
      <div className="flex items-center gap-1">
        {levels.map((l) => (
          <motion.div
            key={l}
            className="flex-1 h-1.5 rounded-full"
            initial={false}
            animate={{
              background: l <= level ? color : 'var(--c-hover-overlay-strong)',
              boxShadow: l === level ? `0 0 6px ${color}60` : 'none',
            }}
            transition={{ duration: 0.3 }}
          />
        ))}
      </div>
    </div>
  );
}
