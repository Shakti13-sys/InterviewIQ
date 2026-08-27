import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Activity, Zap } from 'lucide-react';
import { Logo } from '@/components/Logo';
import type { AIModule } from '@/types';

export function AIThinkingVisualization({
  activeModule,
  progress,
  isThinking,
}: {
  activeModule: string | null;
  progress: number;
  isThinking: boolean;
}) {
  return (
    <AnimatePresence mode="wait">
      {isThinking && activeModule ? (
        <motion.div
          key={activeModule}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="flex items-center gap-4"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
            <motion.div
              className="absolute inset-0 rounded-full bg-[#19B8B5]/20"
              animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <Logo size={26} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="label-mono">Processing</span>
              <span className="text-xs font-medium text-[var(--c-text)] truncate">{activeModule}</span>
            </div>
            <div className="mt-1.5 h-0.5 overflow-hidden rounded-full bg-[var(--c-hover-overlay-strong)]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#19B8B5] to-[#67E8F9]"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
          </div>

          <div className="flex items-end gap-0.5 h-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.div
                key={i}
                className="w-0.5 bg-[#19B8B5] rounded-full"
                animate={{ height: [4, 16, 4] }}
                transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.08 }}
              />
            ))}
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="idle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="flex items-center gap-2.5"
        >
          <Activity className="h-3.5 w-3.5 text-[var(--c-text-muted)]" />
          <span className="label-mono">AI idle — awaiting response</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function AIModulePipeline({
  modules,
}: {
  modules: { module: AIModule; label: string; active: boolean; progress: number }[];
}) {
  return (
    <div className="space-y-1.5">
      {modules.map((m) => (
        <div key={m.module} className="flex items-center gap-3">
          <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
            m.active ? 'bg-[#19B8B5]/15' : m.progress >= 100 ? 'bg-[#6EE7B7]/10' : 'bg-[var(--c-hover-overlay)]'
          }`}>
            {m.active ? (
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                <Zap className="h-2.5 w-2.5 text-[#19B8B5]" />
              </motion.div>
            ) : m.progress >= 100 ? (
              <div className="h-1.5 w-1.5 rounded-full bg-[#6EE7B7]" />
            ) : (
              <div className="h-1 w-1 rounded-full bg-[var(--c-text-muted)]" />
            )}
          </div>
          <span className={`flex-1 text-xs ${m.active ? 'text-[var(--c-text)]' : m.progress >= 100 ? 'text-[var(--c-text-2)]' : 'text-[var(--c-text-3)]'}`}>
            {m.label}
          </span>
          {m.active && <span className="text-[10px] font-mono text-[#19B8B5]">active</span>}
        </div>
      ))}
    </div>
  );
}
