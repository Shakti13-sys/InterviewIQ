import { motion } from 'framer-motion';
import { NeuralCanvas } from '@/components/NeuralCanvas';

export function AmbientBackground({
  variant = 'default',
  neural = true,
}: {
  variant?: 'default' | 'subtle' | 'minimal';
  neural?: boolean;
}) {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[var(--c-bg)]" />

      {neural && <NeuralCanvas density={variant === 'subtle' ? 18 : 28} />}

      <motion.div
        className="absolute -top-40 -left-20 h-[40rem] w-[40rem] rounded-full blur-[140px]"
        style={{ background: 'radial-gradient(circle, var(--c-ambient-1), transparent 70%)' }}
        animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
        transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/3 -right-32 h-[44rem] w-[44rem] rounded-full blur-[150px]"
        style={{ background: 'radial-gradient(circle, var(--c-ambient-2), transparent 70%)' }}
        animate={{ x: [0, -40, 0], y: [0, 50, 0] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
      />
      {variant !== 'minimal' && (
        <motion.div
          className="absolute bottom-0 left-1/3 h-[30rem] w-[30rem] rounded-full blur-[130px]"
          style={{ background: 'radial-gradient(circle, var(--c-ambient-3), transparent 70%)' }}
          animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,var(--c-vignette)_100%)]" />
    </div>
  );
}
