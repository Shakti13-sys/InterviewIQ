import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Briefcase, FileText, Code2, Users, Layers, Check, ShieldAlert } from 'lucide-react';
import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea, Label, FieldError } from '@/components/ui/Input';
import { Logo } from '@/components/Logo';
import type { InterviewConfig, InterviewType, ExperienceLevel } from '@/types';
import { useInterviewStore } from '@/store/interviewStore';

const schema = z.object({
  targetRole: z.string().min(2, 'Enter a role to calibrate questions').max(80, 'Keep under 80 characters'),
  resumeBackground: z.string().min(30, 'Add at least 30 characters for calibration').max(2000, 'Keep under 2000 characters'),
  interviewType: z.enum(['technical', 'behavioral', 'system-design', 'mixed']),
  experienceLevel: z.enum(['entry', 'mid', 'senior', 'staff']),
});

type FormValues = z.infer<typeof schema>;

const interviewTypes: { value: InterviewType; label: string; desc: string; icon: typeof Code2 }[] = [
  { value: 'technical', label: 'Technical', desc: 'Algorithms · data structures · debugging', icon: Code2 },
  { value: 'behavioral', label: 'Behavioral', desc: 'Leadership · conflict · collaboration', icon: Users },
  { value: 'system-design', label: 'System Design', desc: 'Architecture · scale · tradeoffs', icon: Layers },
  { value: 'mixed', label: 'Mixed', desc: 'A full loop — all three disciplines', icon: Briefcase },
];

const experienceLevels: { value: ExperienceLevel; label: string }[] = [
  { value: 'entry', label: 'Entry' },
  { value: 'mid', label: 'Mid' },
  { value: 'senior', label: 'Senior' },
  { value: 'staff', label: 'Staff+' },
];

export function SetupPage() {
  const navigate = useNavigate();
  const startSession = useInterviewStore((s) => s.startSession);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { targetRole: '', resumeBackground: '', interviewType: 'mixed', experienceLevel: 'mid' },
  });

  const selectedType = watch('interviewType');
  const selectedLevel = watch('experienceLevel');
  const roleValue = watch('targetRole');
  const resumeValue = watch('resumeBackground');

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    setError(null);
    const config: InterviewConfig = values;
    try {
      await startSession(config);
      navigate('/interview');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start the interview. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen">
      <AmbientBackground variant="subtle" />
      <div className="mx-auto max-w-xl px-6 pt-24 pb-20">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <a href="/" className="inline-flex items-center gap-1.5 text-xs text-[var(--c-text-3)] hover:text-[var(--c-text)] transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </a>
          <div className="mt-6 flex items-center gap-3">
            <Logo size={32} />
            <div>
              <span className="label-mono">Session Configuration</span>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--c-text)]">Configure your interview</h1>
            </div>
          </div>
          <p className="mt-3 text-sm text-[var(--c-text-2)]">InterviewIQ calibrates questions, difficulty, and AI analysis to these parameters.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4">
            <Section icon={Briefcase} label="Target role">
              <Label htmlFor="targetRole">Role title</Label>
              <Input id="targetRole" placeholder="Senior Frontend Engineer" {...register('targetRole')} aria-invalid={!!errors.targetRole} />
              <div className="mt-1.5 flex items-center justify-between">
                <FieldError>{errors.targetRole?.message}</FieldError>
                {roleValue && <span className="text-[10px] font-mono text-[var(--c-text-muted)] ml-auto">{roleValue.length}/80</span>}
              </div>
            </Section>

            <Section icon={FileText} label="Resume & background">
              <Label htmlFor="resumeBackground">Background</Label>
              <Textarea id="resumeBackground" rows={5} placeholder="4 years as a frontend engineer. Built design systems at a fintech startup, led a migration from Redux to Zustand, shipped a real-time analytics dashboard…" {...register('resumeBackground')} aria-invalid={!!errors.resumeBackground} />
              <div className="mt-1.5 flex items-center justify-between">
                <FieldError>{errors.resumeBackground?.message}</FieldError>
                {resumeValue && <span className="text-[10px] font-mono text-[var(--c-text-muted)] ml-auto">{resumeValue.length}/2000</span>}
              </div>
            </Section>

            <Section icon={Code2} label="Interview type">
              <div className="grid gap-2 sm:grid-cols-2">
                {interviewTypes.map((t) => {
                  const active = selectedType === t.value;
                  return (
                    <button key={t.value} type="button" onClick={() => setValue('interviewType', t.value, { shouldValidate: true })} className={`relative flex items-start gap-2.5 rounded-lg border p-3 text-left transition-all ${active ? 'border-[#19B8B5]/40 bg-[#19B8B5]/8 shadow-glow-teal' : 'border-[var(--c-border)] bg-[var(--c-surface)] hover:border-[var(--c-border-strong)]'}`}>
                      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${active ? 'bg-[#19B8B5]/15' : 'bg-[var(--c-hover-overlay)]'}`}>
                        <t.icon className={`h-3.5 w-3.5 ${active ? 'text-[#19B8B5]' : 'text-[var(--c-text-3)]'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-medium text-[var(--c-text)]">{t.label}</span>
                          {active && <Check className="h-3 w-3 text-[#19B8B5]" />}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--c-text-3)]">{t.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Section>

            <Section icon={Users} label="Experience level">
              <div className="flex flex-wrap gap-2">
                {experienceLevels.map((l) => {
                  const active = selectedLevel === l.value;
                  return (
                    <button key={l.value} type="button" onClick={() => setValue('experienceLevel', l.value, { shouldValidate: true })} className={`rounded-lg border px-3.5 py-1.5 text-[13px] transition-all ${active ? 'border-[#67E8F9]/30 bg-[#67E8F9]/10 text-[#67E8F9]' : 'border-[var(--c-border)] bg-[var(--c-surface)] text-[var(--c-text-2)] hover:border-[var(--c-border-strong)]'}`}>
                      {l.label}
                    </button>
                  );
                })}
              </div>
            </Section>

            {error && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-[#EF4444]/25 bg-[#EF4444]/8 px-3.5 py-2.5 text-xs text-[#EF4444]">
                {error}
              </motion.div>
            )}

            {/* MANDATORY AI DISCLOSURE NOTICE */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-300 flex items-start gap-2.5 shadow-sm">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
              <div>
                <span className="font-semibold text-amber-300">AI Interaction Disclosure ⚠️</span>
                <p className="mt-0.5 text-[11px] leading-relaxed text-amber-200/80">
                  By starting this session, you acknowledge that you will be interacting with an autonomous multi-persona AI panel. All questions, live voice speech, and performance evaluations are generated by AI in real time.
                </p>
              </div>
            </div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="flex items-center justify-between gap-4 pt-2">
              <p className="text-[10px] font-mono text-[var(--c-text-muted)]">5 questions · ~15 min</p>
              <Button type="submit" size="md" disabled={submitting} className="group">
                {submitting ? 'Initializing…' : 'Launch interview'}
                {!submitting && <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />}
              </Button>
            </motion.div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}

function Section({ icon: Icon, label, children }: { icon: typeof Briefcase; label: string; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <Icon className="h-3.5 w-3.5 text-[#19B8B5]" />
        <span className="label-mono">{label}</span>
      </div>
      {children}
    </Card>
  );
}
