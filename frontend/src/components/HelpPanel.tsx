import { motion, AnimatePresence } from 'framer-motion';
import { X, HelpCircle, BookOpen, MessageSquare, Keyboard, Bug, Mail, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useUIStore } from '@/store/uiStore';

const FAQS = [
  { q: 'How does the AI evaluate my responses?', a: 'InterviewIQ analyzes your answers across six dimensions — technical depth, communication clarity, confidence, problem-solving, behavioral structure, and system design. Each response is scored in real time, and the AI adapts question difficulty based on your performance.' },
  { q: 'Can I pause an interview?', a: 'Interviews are designed to be completed in one sitting (~15 minutes). You can end early at any time and still receive a report based on answered questions. The timer runs continuously to simulate real interview pressure.' },
  { q: 'What interview types are available?', a: 'You can choose Technical, Behavioral, System Design, or a Mixed full-loop. Each type selects questions from a calibrated bank and adjusts the evaluation rubric accordingly.' },
  { q: 'How accurate is the confidence score?', a: 'The confidence estimator analyzes answer length, structural language, and hedging patterns. It is a heuristic proxy — not a psychological assessment — meant to help you self-aware your delivery.' },
];

const SHORTCUTS = [
  { keys: 'Enter', action: 'Submit answer' },
  { keys: 'Shift + Enter', action: 'New line in answer' },
  { keys: 'Esc', action: 'Close modal or panel' },
];

function Accordion({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-[var(--c-border-subtle)] last:border-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between py-3 text-left"
      >
        <span className="text-[13px] font-medium text-[var(--c-text)]">{q}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[var(--c-text-3)] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="pb-3 text-[12px] leading-relaxed text-[var(--c-text-2)]">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HelpLink({ icon: Icon, title, desc }: { icon: typeof BookOpen; title: string; desc: string }) {
  return (
    <a href="#" className="flex items-center gap-3 rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-3 transition-colors hover:border-[var(--c-border-strong)]">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--c-hover-overlay)]">
        <Icon className="h-4 w-4 text-[#67E8F9]" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium text-[var(--c-text)]">{title}</div>
        <div className="text-[11px] text-[var(--c-text-3)]">{desc}</div>
      </div>
    </a>
  );
}

export function HelpPanel() {
  const { helpOpen, closeHelp } = useUIStore();

  return (
    <AnimatePresence>
      {helpOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={closeHelp}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 40 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-[var(--c-border)] bg-[var(--c-surface)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--c-border-subtle)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="h-4 w-4 text-[#19B8B5]" />
                <span className="text-sm font-semibold text-[var(--c-text)]">Help &amp; Support</span>
              </div>
              <button
                onClick={closeHelp}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-text-3)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] transition-colors"
                aria-label="Close help"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Quick links */}
              <div>
                <span className="label-mono mb-2 block">Help Center</span>
                <div className="grid gap-2 sm:grid-cols-2">
                  <HelpLink icon={BookOpen} title="Documentation" desc="Guides and API reference" />
                  <HelpLink icon={MessageSquare} title="Community" desc="Discussions and tips" />
                  <HelpLink icon={Mail} title="Contact Support" desc="Reach our team directly" />
                  <HelpLink icon={Bug} title="Report a Bug" desc="Help us improve the platform" />
                </div>
              </div>

              {/* FAQ */}
              <div>
                <span className="label-mono mb-2 block">Frequently Asked Questions</span>
                <div className="rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] px-4">
                  {FAQS.map((f) => <Accordion key={f.q} {...f} />)}
                </div>
              </div>

              {/* Shortcuts */}
              <div>
                <span className="label-mono mb-2 block">Keyboard Shortcuts</span>
                <div className="rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-4 space-y-2.5">
                  {SHORTCUTS.map((s) => (
                    <div key={s.keys} className="flex items-center justify-between">
                      <span className="text-[12px] text-[var(--c-text-2)]">{s.action}</span>
                      <div className="flex items-center gap-1">
                        {s.keys.split(' + ').map((k) => (
                          <kbd key={k} className="inline-flex items-center rounded-md border border-[var(--c-border)] bg-[var(--c-hover-overlay)] px-2 py-0.5 text-[10px] font-mono text-[var(--c-text-2)]">
                            {k}
                          </kbd>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <Keyboard className="h-3.5 w-3.5 text-[#67E8F9]" />
                  <span className="label-mono">Need more help?</span>
                </div>
                <p className="text-[12px] leading-relaxed text-[var(--c-text-2)]">
                  Our support team responds within 24 hours. Contact us at <span className="text-[#67E8F9]">support@interviewiq.ai</span> for any questions not covered here.
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
