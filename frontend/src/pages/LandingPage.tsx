import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Activity, Target, Zap, CheckCircle2, TrendingUp, Clock, Brain,
} from 'lucide-react';
import { AmbientBackground } from '@/components/AmbientBackground';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/Button';
import { ConfidenceMeter, DifficultyIndicator } from '@/components/ui/Meters';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { Logo } from '@/components/Logo';

export function LandingPage() {
  return (
    <div className="relative min-h-screen flex flex-col justify-between">
      <AmbientBackground />
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-32 pb-12 px-6">
        <div className="mx-auto max-w-6xl">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex items-center gap-2 mb-4">
            <span className="flex h-1.5 w-1.5 rounded-full bg-[#19B8B5] animate-pulse-soft" />
            <span className="label-mono">AI Interview Operating System</span>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05 }} className="text-balance text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--c-text)] sm:text-4xl md:text-5xl max-w-3xl">
            Master every interview
            <br />
            <span className="bg-gradient-to-r from-[#19B8B5] to-[#67E8F9] bg-clip-text text-transparent">with AI.</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="mt-5 max-w-xl text-sm md:text-base leading-relaxed text-[var(--c-text-2)]">
            A real-time AI interview control center that adapts difficulty, analyzes your confidence, and produces an enterprise-grade evaluation report. Not a chatbot. Not a dashboard. An operating system.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25 }} className="mt-7 flex items-center gap-3">
            <Link to="/setup">
              <Button size="md" className="group">Launch a session<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></Button>
            </Link>
            <span className="text-xs text-[var(--c-text-muted)]">5 questions · ~15 min · no sign-up</span>
          </motion.div>
        </div>
      </section>

      {/* Product Preview */}
      <section className="px-6 pb-12">
        <motion.div initial={{ opacity: 0, y: 40, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.3 }} className="mx-auto max-w-6xl">
          <ProductPreview />
        </motion.div>
      </section>

      {/* How it works */}
      <section className="px-6 py-10">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-2 mb-6">
            <span className="label-mono">How it works</span>
            <div className="h-px flex-1 bg-gradient-to-r from-[var(--c-border)] to-transparent" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Target, label: 'Configure', desc: 'Set your role, background, and interview type.' },
              { icon: Activity, label: 'Interview', desc: 'Answer questions in the live control center with real-time AI analysis.' },
              { icon: TrendingUp, label: 'Evaluate', desc: 'Get an enterprise-grade report with hiring readiness and a practice roadmap.' },
            ].map((s, i) => (
              <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="flex items-start gap-3 rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-surface)] p-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#19B8B5]/10">
                  <s.icon className="h-4 w-4 text-[#19B8B5]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-[var(--c-text-muted)]">0{i + 1}</span>
                    <h3 className="text-sm font-medium text-[var(--c-text)]">{s.label}</h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--c-text-3)]">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Counter Bar */}
      <section className="px-6 py-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-border)] md:grid-cols-4">
            {[
              { label: 'Dimensions scored', value: 6, suffix: '' },
              { label: 'Questions per session', value: 5, suffix: '' },
              { label: 'AI modules live', value: 7, suffix: '' },
              { label: 'Avg session', value: 15, suffix: 'min' },
            ].map((m) => (
              <div key={m.label} className="bg-[var(--c-surface)] p-5">
                <AnimatedCounter value={m.value} suffix={m.suffix} className="text-2xl font-semibold tabular-nums text-[var(--c-text)]" />
                <p className="mt-1 label-mono">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section (Expanded to max-w-6xl) */}
      <section className="px-6 py-12">
        <div className="mx-auto max-w-6xl">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="relative overflow-hidden rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)] p-10 md:p-14 text-center shadow-card">
            <div className="absolute inset-0 neural-bg" />
            <div className="relative z-10 max-w-xl mx-auto">
              <Zap className="mx-auto h-6 w-6 text-[#19B8B5]" />
              <h2 className="mt-4 text-2xl md:text-3xl font-semibold text-[var(--c-text)]">Find out where you stand.</h2>
              <p className="mt-2 text-sm text-[var(--c-text-2)]">Run a full mock interview and get an enterprise evaluation in minutes.</p>
              <Link to="/setup" className="mt-6 inline-block">
                <Button size="md" className="group">Launch session<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function ProductPreview() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--c-border)] shadow-elevated bg-[var(--c-surface)]">
      <div className="flex items-center justify-between border-b border-[var(--c-border-subtle)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="h-2 w-2 rounded-full bg-[var(--c-text-muted)]/50" />
            <div className="h-2 w-2 rounded-full bg-[var(--c-text-muted)]/50" />
            <div className="h-2 w-2 rounded-full bg-[var(--c-text-muted)]/50" />
          </div>
          <span className="ml-2 text-[10px] font-mono text-[var(--c-text-muted)]">InterviewIQ — interview control center</span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#19B8B5]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#19B8B5] animate-pulse-soft" />LIVE
        </div>
      </div>

      <div className="grid grid-cols-12 gap-px bg-[var(--c-border)] min-h-[420px]">
        <div className="col-span-3 bg-[var(--c-surface)] p-4 hidden sm:block">
          <span className="label-mono">Timeline</span>
          <div className="mt-3 space-y-2">
            {['Introduction', 'Algorithms', 'System Design', 'Collaboration', 'Tradeoffs'].map((q, i) => (
              <motion.div key={q} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.1 }} className="flex items-center gap-2">
                <div className={`flex h-5 w-5 items-center justify-center rounded text-[9px] font-mono ${i < 2 ? 'bg-[#19B8B5]/15 text-[#19B8B5]' : i === 2 ? 'bg-[#67E8F9]/15 text-[#67E8F9]' : 'bg-[var(--c-hover-overlay)] text-[var(--c-text-muted)]'}`}>
                  {i < 2 ? '✓' : i + 1}
                </div>
                <span className={`text-[10px] truncate ${i === 2 ? 'text-[var(--c-text)] font-medium' : 'text-[var(--c-text-3)]'}`}>{q}</span>
                {i === 2 && <span className="ml-auto h-1 w-1 rounded-full bg-[#67E8F9] animate-pulse-soft" />}
              </motion.div>
            ))}
          </div>
          <div className="mt-6">
            <span className="label-mono">AI Modules</span>
            <div className="mt-2.5 space-y-1.5">
              {['Resume Analysis', 'Skill Mapping', 'Reasoning'].map((m, i) => (
                <motion.div key={m} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 + i * 0.15 }} className="flex items-center gap-2">
                  <div className={`h-1.5 w-1.5 rounded-full ${i < 2 ? 'bg-[#6EE7B7]' : 'bg-[#19B8B5] animate-pulse-soft'}`} />
                  <span className="text-[10px] text-[var(--c-text-3)]">{m}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-12 sm:col-span-6 bg-[var(--c-surface)] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="label-mono">Question 03 · System Design</span>
              <DifficultyIndicator level={4} compact />
            </div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-4">
              <p className="text-xs md:text-sm leading-relaxed text-[var(--c-text)]">Sketch a notification system delivering across email, push, and SMS with guaranteed ordering per user.</p>
            </motion.div>
            <div className="mt-3 rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-surface)] p-4 min-h-[110px]">
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="text-xs leading-relaxed text-[var(--c-text-2)]">
                I'd start with a message queue per channel to decouple producers from delivery. For ordering, I'd use a sequence number per user partitioned by user ID…
                <motion.span animate={{ opacity: [1, 0, 1] }} transition={{ duration: 1, repeat: Infinity }} className="inline-block w-1.5 h-3 bg-[#19B8B5] ml-0.5 align-middle" />
              </motion.p>
            </div>
          </div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }} className="mt-3 flex items-center gap-3 rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-card)] px-3 py-2">
            <div className="relative flex h-6 w-6 items-center justify-center">
              <motion.div className="absolute inset-0 rounded-full bg-[#19B8B5]/20" animate={{ scale: [1, 1.5, 1], opacity: [0.6, 0, 0.6] }} transition={{ duration: 2, repeat: Infinity }} />
              <Brain className="h-3.5 w-3.5 text-[#19B8B5]" />
            </div>
            <span className="text-[10px] font-mono text-[#19B8B5]">Behavior Analysis</span>
            <div className="ml-auto flex items-end gap-0.5 h-4">
              {[0, 1, 2, 3].map((i) => (
                <motion.div key={i} className="w-0.5 bg-[#19B8B5] rounded-full" animate={{ height: [3, 12, 3] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.08 }} />
              ))}
            </div>
          </motion.div>
        </div>

        <div className="col-span-12 sm:col-span-3 bg-[var(--c-surface)] p-4 border-l border-[var(--c-border-subtle)] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Clock className="h-3 w-3 text-[var(--c-text-3)]" />
              <span className="label-mono">Session</span>
              <span className="ml-auto text-xs font-mono tabular-nums text-[var(--c-text)]">08:42</span>
            </div>
            <div className="mb-4"><ConfidenceMeter score={72} compact /></div>
            <div className="divider mb-3" />
            <span className="label-mono">Progress</span>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--c-hover-overlay-strong)]">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#19B8B5] to-[#67E8F9]" initial={{ width: 0 }} animate={{ width: '60%' }} transition={{ delay: 0.8, duration: 1 }} />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] font-mono text-[var(--c-text-muted)]"><span>3/5</span><span>60%</span></div>
            <div className="divider my-3" />
            <span className="label-mono">Live metrics</span>
            <div className="mt-2 space-y-2">
              {[{ label: 'Depth', value: 78 }, { label: 'Clarity', value: 65 }].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[10px] mb-1"><span className="text-[var(--c-text-3)]">{m.label}</span><span className="font-mono text-[var(--c-text-2)]">{m.value}</span></div>
                  <div className="h-1 overflow-hidden rounded-full bg-[var(--c-hover-overlay-strong)]">
                    <motion.div className="h-full rounded-full bg-[#19B8B5]" initial={{ width: 0 }} animate={{ width: `${m.value}%` }} transition={{ delay: 1, duration: 0.8 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}