import { motion } from 'framer-motion';

export function ScoreArc({
  score,
  size = 120,
  stroke = 6,
  label = 'Score',
}: {
  score: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#6EE7B7' : score >= 65 ? '#19B8B5' : score >= 50 ? '#FBBF24' : '#EF4444';

  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size, height: size / 2 + 16 }}>
      <svg width={size} height={size / 2 + 4} className="overflow-visible">
        <path
          d={`M ${stroke / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - stroke / 2} ${size / 2}`}
          fill="none"
          stroke="var(--c-hover-overlay-strong)"
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        <motion.path
          d={`M ${stroke / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - stroke / 2} ${size / 2}`}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          whileInView={{ strokeDashoffset: offset }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: 'easeOut', delay: 0.2 }}
          style={{ filter: `drop-shadow(0 0 6px ${color}50)` }}
        />
      </svg>
      <div className="absolute bottom-0 flex flex-col items-center">
        <motion.span
          className="text-2xl font-bold tabular-nums text-[var(--c-text)]"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
        >
          {score}
        </motion.span>
        <span className="label-mono mt-0.5">{label}</span>
      </div>
    </div>
  );
}
