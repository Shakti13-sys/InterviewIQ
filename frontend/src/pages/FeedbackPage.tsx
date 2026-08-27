import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell,
} from 'recharts';
import {
  ArrowLeft, ArrowRight, Brain, CheckCircle2, AlertTriangle, Eye, Target,
  TrendingUp, Clock, MessageSquare, Sparkles, RotateCcw, Download, Lightbulb,
  FileText, Award, Briefcase, Zap, Volume2, VolumeX, Users, ThumbsUp, ShieldAlert,
} from 'lucide-react';
import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ScoreArc } from '@/components/ui/ScoreRings';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { Logo } from '@/components/Logo';
import { useInterviewStore } from '@/store/interviewStore';
import { useVoiceAssistant } from '@/lib/useVoiceAssistant';
import { formatDurationFull } from '@/lib/utils';
import type { FeedbackReport, CoachInsight, InterviewerDebrief, InterviewerPersona } from '@/types';

const C = {
  primary: '#19B8B5',
  secondary: '#67E8F9',
  success: '#6EE7B7',
  warning: '#FBBF24',
  attention: '#FB923C',
  critical: '#EF4444',
  behavioral: '#A78BFA',
};

const DEFAULT_PANEL_DEBRIEFS: InterviewerDebrief[] = [
  {
    personaId: 'alex_tech',
    name: 'Alex Chen',
    role: 'Tech Lead',
    title: 'Principal Systems Architect',
    avatar: 'AC',
    color: '#19B8B5',
    verdict: 'hire',
    verdictLabel: 'Hire',
    score: 84,
    summary: 'Strong technical instincts and clear architectural decomposition. The candidate showed solid familiarity with distributed systems, concurrency, and caching patterns.',
    strengths: ['Clean architectural breakdown', 'Strong understanding of data storage tradeoffs', 'Practical engineering reasoning'],
    concerns: ['Could provide deeper quantitative metrics on partition recovery and latency budgets'],
    keyQuote: 'Technically capable engineer who demonstrates solid systems intuition and sound design choices.',
  },
  {
    personaId: 'sarah_pm',
    name: 'Sarah Jenkins',
    role: 'Product Manager',
    title: 'VP of Product Strategy',
    avatar: 'SJ',
    color: '#F59E0B',
    verdict: 'lean-hire',
    verdictLabel: 'Lean Hire',
    score: 78,
    summary: 'The candidate effectively addresses user-facing latency and conversion impact when prompted. Needs to proactively ground technical proposals in business outcomes without waiting for follow-up prompts.',
    strengths: ['Strong responsiveness to customer-impact challenges', 'Clear communication of user benefits'],
    concerns: ['Proactively articulate business ROI and KPI impact earlier in technical solutions'],
    keyQuote: 'Shows great potential once prompted on customer tradeoffs; needs to proactively lead with user value.',
  },
  {
    personaId: 'david_hm',
    name: 'David Vance',
    role: 'Hiring Manager',
    title: 'Director of Engineering',
    avatar: 'DV',
    color: '#3B82F6',
    verdict: 'hire',
    verdictLabel: 'Hire',
    score: 82,
    summary: 'Demonstrated high accountability, collaborative mindset, and structured storytelling. Would integrate smoothly into the team and raise engineering execution standards.',
    strengths: ['High ownership and maturity', 'Concise and structured explanations', 'Strong culture fit'],
    concerns: ['Keep behavioral answers structured tightly around personal impact'],
    keyQuote: 'A high-ownership engineer who communicates with clarity and will elevate our team culture.',
  },
  {
    personaId: 'elena_cx',
    name: 'Elena Rostova',
    role: 'Reliability & Ops',
    title: 'Lead Reliability Architect',
    avatar: 'ER',
    color: '#EC4899',
    verdict: 'hire',
    verdictLabel: 'Hire',
    score: 80,
    summary: 'Appreciates production resilience and fault tolerance. Showed good instincts on failover, retry budgets, and graceful degradation during scale events.',
    strengths: ['Thought through edge cases and failure modes', 'Realistic operational mindset'],
    concerns: ['Include more telemetry, structured logging, and observability instrumentation details'],
    keyQuote: 'Understands real-world production realities and designs for graceful system degradation.',
  },
];

export function FeedbackPage() {
  const navigate = useNavigate();
  const { report, config, reset } = useInterviewStore();
  const [loading, setLoading] = useState(!report);
  const [activeSpeakingPersonaId, setActiveSpeakingPersonaId] = useState<string | null>(null);

  const voice = useVoiceAssistant();

  useEffect(() => {
    if (!report) { const t = setTimeout(() => { if (!report) navigate('/setup'); }, 2000); return () => clearTimeout(t); }
    setLoading(false);
  }, [report, navigate]);

  if (loading || !report) {
    return (<div className="relative flex min-h-screen items-center justify-center"><AmbientBackground variant="subtle" /><LoadingState /></div>);
  }

  const handleRestart = () => {
    voice.interrupt();
    reset();
    navigate('/setup');
  };

  const debriefs = (report.panelDebriefs && report.panelDebriefs.length > 0) ? report.panelDebriefs : DEFAULT_PANEL_DEBRIEFS;

  const handlePlayDebrief = (debrief: InterviewerDebrief) => {
    if (voice.isSpeaking && activeSpeakingPersonaId === debrief.personaId) {
      voice.interrupt();
      setActiveSpeakingPersonaId(null);
      return;
    }

    voice.interrupt();
    setActiveSpeakingPersonaId(debrief.personaId);

    const personaObj: InterviewerPersona = {
      id: debrief.personaId,
      name: debrief.name,
      role: debrief.role,
      title: debrief.title,
      avatar: debrief.avatar,
      color: debrief.color,
      bio: debrief.summary,
      voicePitch: debrief.personaId === 'sarah_pm' ? 1.15 : debrief.personaId === 'elena_cx' ? 1.05 : debrief.personaId === 'david_hm' ? 0.95 : 1.0,
      voiceRate: 1.0,
    };

    const textToSpeak = `${debrief.name}, ${debrief.role}. My verdict is ${debrief.verdictLabel}. ${debrief.keyQuote} Overall summary: ${debrief.summary}`;
    voice.speak(textToSpeak, personaObj);
  };

  const handlePlayFullRoundTable = () => {
    if (voice.isSpeaking) {
      voice.interrupt();
      setActiveSpeakingPersonaId(null);
      return;
    }

    const fullScript = debriefs
      .map((d) => `${d.name}, ${d.role}. Verdict: ${d.verdictLabel}. ${d.keyQuote} ${d.summary}`)
      .join(' ... Next panel member: ');

    setActiveSpeakingPersonaId('all');
    voice.speak(fullScript, null);
  };

  return (
    <div className="relative min-h-screen">
      <AmbientBackground variant="subtle" neural={false} />

      <div className="sticky top-0 z-40 border-b border-[var(--c-border-subtle)] bg-[var(--c-bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-2.5">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--c-text-3)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)]"><ArrowLeft className="h-3.5 w-3.5" /></button>
            <div className="flex items-center gap-2">
              <Logo size={26} />
              <span className="text-sm font-semibold text-[var(--c-text)]">Interview Report</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm"><Download className="h-3 w-3" /> Export</Button>
            <Button size="sm" onClick={handleRestart}><RotateCcw className="h-3 w-3" /> New interview</Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-6 space-y-6">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="flex items-center gap-2 mb-2"><Sparkles className="h-3 w-3 text-[#19B8B5]" /><span className="label-mono">AI Evaluation Report</span></div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--c-text)]">{config?.targetRole}</h1>
          <p className="mt-1 text-xs text-[var(--c-text-3)]">{report.questionCount} questions · {formatDurationFull(report.durationSeconds)} · Generated {new Date(report.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        </motion.div>

        {/* OVERVIEW SCORE & EXECUTIVE SUMMARY */}
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card className="flex h-full flex-col items-center justify-center p-5">
              <ScoreArc score={report.hiringReadiness} size={140} label="Hiring Readiness" />
              <div className="mt-3 flex items-center gap-2">
                <span className={`h-1.5 w-1.5 rounded-full ${verdictColor(report.hiringRecommendation.verdict)}`} />
                <span className="text-xs font-medium text-[var(--c-text)]">{report.hiringRecommendation.label}</span>
              </div>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="flex h-full flex-col p-5">
              <div className="flex items-center gap-2 mb-2"><FileText className="h-3.5 w-3.5 text-[#19B8B5]" /><span className="label-mono">Executive Summary</span></div>
              <p className="flex-1 text-[13px] leading-relaxed text-[var(--c-text-2)]">{report.executiveSummary}</p>
              <div className="mt-3 rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-surface)] p-3">
                <div className="flex items-start gap-2"><Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#67E8F9]" /><div><span className="label-mono text-[#67E8F9]">Hiring Recommendation</span><p className="mt-1 text-xs leading-relaxed text-[var(--c-text-2)]">{report.hiringRecommendation.rationale}</p></div></div>
              </div>
            </Card>
          </motion.div>
        </div>

        {/* ================================================================ */}
        {/* NEW: AI PANEL ROUND-TABLE DEBRIEF (INDIVIDUAL INTERVIEWER VOICES) */}
        {/* ================================================================ */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <PanelHeader icon={Users} title="AI Interviewer Panel Debrief (Round-Table Assessment)" />
            <button
              onClick={handlePlayFullRoundTable}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeSpeakingPersonaId === 'all' && voice.isSpeaking
                  ? 'bg-[#19B8B5] text-[#07141D] shadow-glow-teal animate-pulse'
                  : 'bg-[var(--c-surface)] text-[var(--c-text)] border border-[var(--c-border)] hover:border-[#19B8B5]/40 hover:bg-[#19B8B5]/10'
              }`}
            >
              {activeSpeakingPersonaId === 'all' && voice.isSpeaking ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 animate-bounce" />
                  <span>Playing Full Panel Debrief… (Stop)</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#19B8B5]" />
                  <span>🔊 Play Full Panel Debrief</span>
                </>
              )}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {debriefs.map((debrief, i) => {
              const isSpeakingThis = voice.isSpeaking && (activeSpeakingPersonaId === debrief.personaId || activeSpeakingPersonaId === 'all');
              const color = debrief.color || '#19B8B5';

              return (
                <motion.div
                  key={debrief.personaId || i}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.06 }}
                >
                  <Card
                    className={`flex flex-col justify-between p-5 transition-all ${
                      isSpeakingThis
                        ? 'ring-2 ring-[var(--c-primary)] shadow-lg shadow-[var(--c-primary)]/10 border-[var(--c-primary)]'
                        : 'border-[var(--c-border-subtle)]'
                    }`}
                  >
                    <div>
                      {/* Interviewer Header */}
                      <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-[var(--c-border-subtle)]">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                            style={{ backgroundColor: color }}
                          >
                            {debrief.avatar || debrief.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-[var(--c-text)] truncate">{debrief.name}</h4>
                              <span
                                className="text-[10px] font-mono px-1.5 py-0.2 rounded font-medium shrink-0"
                                style={{ backgroundColor: `${color}18`, color }}
                              >
                                {debrief.role}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--c-text-3)] truncate">{debrief.title}</p>
                          </div>
                        </div>

                        {/* Verdict Badge & Score */}
                        <div className="flex flex-col items-end shrink-0">
                          <span
                            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md"
                            style={{
                              backgroundColor: debrief.verdict === 'strong-hire' || debrief.verdict === 'hire' ? 'rgba(110,231,183,0.15)' : 'rgba(251,191,36,0.15)',
                              color: debrief.verdict === 'strong-hire' || debrief.verdict === 'hire' ? '#6EE7B7' : '#FBBF24',
                            }}
                          >
                            {debrief.verdictLabel}
                          </span>
                          <span className="text-[10px] font-mono text-[var(--c-text-muted)] mt-0.5">{debrief.score}/100</span>
                        </div>
                      </div>

                      {/* Key Quote Callout */}
                      <div
                        className="rounded-xl p-3 mb-3 text-xs italic leading-relaxed text-[var(--c-text)] border"
                        style={{ backgroundColor: `${color}08`, borderColor: `${color}25` }}
                      >
                        "{debrief.keyQuote}"
                      </div>

                      {/* Detailed Summary */}
                      <p className="text-xs leading-relaxed text-[var(--c-text-2)] mb-3">{debrief.summary}</p>

                      {/* Strengths & Concerns Pills */}
                      <div className="space-y-2 text-[11px]">
                        <div>
                          <span className="font-mono text-[10px] text-[#6EE7B7] flex items-center gap-1 mb-1">
                            <CheckCircle2 className="h-3 w-3" /> Key Strengths Noted
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {debrief.strengths.map((str, idx) => (
                              <span key={idx} className="rounded-md border border-[#6EE7B7]/20 bg-[#6EE7B7]/8 px-2 py-0.5 text-[#6EE7B7] text-[10px]">
                                {str}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="font-mono text-[10px] text-[#FBBF24] flex items-center gap-1 mb-1">
                            <AlertTriangle className="h-3 w-3" /> Areas to Refine
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {debrief.concerns.map((con, idx) => (
                              <span key={idx} className="rounded-md border border-[#FBBF24]/20 bg-[#FBBF24]/8 px-2 py-0.5 text-[#FBBF24] text-[10px]">
                                {con}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Audio Listen Button for this Interviewer */}
                    <div className="mt-4 pt-3 border-t border-[var(--c-border-subtle)] flex items-center justify-between">
                      <button
                        onClick={() => handlePlayDebrief(debrief)}
                        className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                          isSpeakingThis && activeSpeakingPersonaId === debrief.personaId
                            ? 'bg-[#19B8B5] text-[#07141D] shadow-glow-teal animate-pulse'
                            : 'bg-[var(--c-surface)] text-[var(--c-text)] border border-[var(--c-border)] hover:border-[#19B8B5]/40 hover:bg-[#19B8B5]/10'
                        }`}
                      >
                        {isSpeakingThis && activeSpeakingPersonaId === debrief.personaId ? (
                          <>
                            <Volume2 className="h-3.5 w-3.5 animate-bounce" />
                            <span>Speaking… (Click to Stop)</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" style={{ color }} />
                            <span>🔊 Listen to {debrief.name.split(' ')[0]}'s Feedback</span>
                          </>
                        )}
                      </button>

                      {isSpeakingThis && (
                        <span className="flex gap-0.5 items-end h-3">
                          <span className="w-1 bg-[#19B8B5] animate-bounce h-2" />
                          <span className="w-1 bg-[#19B8B5] animate-bounce h-3 delay-75" />
                          <span className="w-1 bg-[#19B8B5] animate-bounce h-1.5 delay-150" />
                        </span>
                      )}
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-border)]">
            <IndexCard label="Performance Index" value={report.performanceIndex} icon={Target} color={C.primary} />
            <IndexCard label="Confidence Index" value={report.confidenceIndex} icon={TrendingUp} color={C.secondary} />
            <IndexCard label="Communication Index" value={report.communicationIndex} icon={MessageSquare} color={C.behavioral} />
          </div>
        </motion.div>

        <div className="grid gap-4 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-1"><Target className="h-3.5 w-3.5 text-[#19B8B5]" /><span className="label-mono">Skill Radar</span></div>
              <p className="mb-3 text-xs text-[var(--c-text-3)]">Multi-dimensional performance evaluation.</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={report.skillRadar}>
                    <PolarGrid stroke="var(--c-border)" />
                    <PolarAngleAxis dataKey="dimension" tick={{ fill: 'var(--c-text-3)', fontSize: 10 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar dataKey="score" stroke={C.primary} strokeWidth={1.5} fill={C.primary} fillOpacity={0.2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-1"><TrendingUp className="h-3.5 w-3.5 text-[#67E8F9]" /><span className="label-mono">Confidence &amp; Communication Trend</span></div>
              <p className="mb-3 text-xs text-[var(--c-text-3)]">Per-question progression across the session.</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mergeTrends(report)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border-subtle)" />
                    <XAxis dataKey="question" tick={{ fill: 'var(--c-text-3)', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: 'var(--c-text-3)', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: 'var(--c-card)', border: '1px solid var(--c-border)', borderRadius: 10, fontSize: 11, color: 'var(--c-text)' }} />
                    <Line type="monotone" dataKey="confidence" stroke={C.primary} strokeWidth={2} dot={{ fill: C.primary, r: 3 }} />
                    <Line type="monotone" dataKey="communication" stroke={C.behavioral} strokeWidth={2} dot={{ fill: C.behavioral, r: 3 }} strokeDasharray="4 2" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center gap-4 text-[10px] font-mono">
                <span className="flex items-center gap-1.5 text-[#19B8B5]"><span className="h-2 w-2 rounded-full bg-[#19B8B5]" /> Confidence</span>
                <span className="flex items-center gap-1.5 text-[#A78BFA]"><span className="h-2 w-2 rounded-full bg-[#A78BFA]" /> Communication</span>
              </div>
            </Card>
          </motion.div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <SkillAnalysisCard title="Technical Analysis" data={report.technicalAnalysis} icon={Zap} accent={C.primary} delay={0.1} />
          <SkillAnalysisCard title="Behavior Analysis" data={report.behaviorAnalysis} icon={Eye} accent={C.behavioral} delay={0.15} />
        </div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <PanelHeader icon={Lightbulb} title="Coach Insights" />
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {report.coachInsights.map((ins: import('@/types').CoachInsight, i: number) => <CoachInsightCard key={ins.id} insight={ins} delay={i * 0.08} />)}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <PanelHeader icon={Target} title="Improvement Priorities (Impact vs. Effort)" />
          <Card className="mt-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <p className="text-xs text-[var(--c-text-3)]">Prioritized actionable areas to maximize your interview score with estimated preparation effort.</p>
              <div className="flex items-center gap-5 text-[11px] font-mono">
                <span className="flex items-center gap-2 text-[#19B8B5] font-medium"><span className="h-3 w-3 rounded-md bg-[#19B8B5] shadow-glow-teal" /> Expected Impact (1-10)</span>
                <span className="flex items-center gap-2 text-[#A78BFA] font-medium"><span className="h-3 w-3 rounded-md bg-[#A78BFA]" /> Required Effort (1-10)</span>
              </div>
            </div>

            {(() => {
              const basePriorities = report.improvementPriorities || [];
              const defaultCatalog = [
                { id: 'prio-1', area: 'Edge Case & Failure Modes', impact: 8.5, effort: 4.0, description: 'Explicitly identify error-handling paths and edge cases before implementing solutions.' },
                { id: 'prio-2', area: 'Tradeoff Justification', impact: 9.0, effort: 5.5, description: 'Structure technical answers around why specific patterns were chosen over alternatives.' },
                { id: 'prio-3', area: 'Quantitative Impact Framing', impact: 7.5, effort: 3.5, description: 'Quantify outcomes with concrete latency, throughput, or business metrics.' },
                { id: 'prio-4', area: 'Concise STAR Framing', impact: 8.0, effort: 4.5, description: 'Keep context concise to spend 70% of answer time on your specific actions and results.' },
              ];
              const existingAreas = new Set(basePriorities.map((p: import('@/types').ImprovementPriority) => p.area.toLowerCase()));
              const enriched = [...basePriorities];
              for (const item of defaultCatalog) {
                if (enriched.length >= 3) break;
                if (!existingAreas.has(item.area.toLowerCase())) {
                  enriched.push({ ...item, id: `prio-${enriched.length + 1}` });
                  existingAreas.add(item.area.toLowerCase());
                }
              }

              const chartData = enriched.map(p => {
                const rawImp = Number(p.impact) || 8;
                const rawEff = Number(p.effort) || 5;
                return {
                  ...p,
                  name: p.area,
                  impact: rawImp > 10 ? Math.round(rawImp / 10) : Number(rawImp.toFixed(1)),
                  effort: rawEff > 10 ? Math.round(rawEff / 10) : Number(rawEff.toFixed(1)),
                };
              });

              const chartHeight = Math.max(220, chartData.length * 64);

              return (
                <>
                  <div style={{ height: chartHeight }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        layout="vertical"
                        barGap={5}
                        barCategoryGap="25%"
                        margin={{ top: 10, right: 30, left: 15, bottom: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border-subtle)" horizontal={false} />
                        <XAxis type="number" domain={[0, 10]} tick={{ fill: 'var(--c-text-3)', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="name" tick={{ fill: 'var(--c-text)', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} width={180} />
                        <Tooltip
                          contentStyle={{ background: 'var(--c-card)', border: '1px solid var(--c-border)', borderRadius: 12, fontSize: 12, color: 'var(--c-text)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}
                          cursor={{ fill: 'var(--c-hover-overlay)' }}
                          formatter={(val: any, name: any) => [
                            `${val} / 10`,
                            name === 'impact' ? 'Expected Impact' : 'Required Effort',
                          ]}
                        />
                        <Bar dataKey="impact" name="impact" fill={C.primary} radius={[0, 6, 6, 0]} barSize={18} />
                        <Bar dataKey="effort" name="effort" fill={C.behavioral} radius={[0, 6, 6, 0]} barSize={18} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {chartData.map((p, i) => {
                      const imp = p.impact;
                      const eff = p.effort;
                      const badgeText = imp >= 8.5 && eff <= 5 ? 'Quick Win' : imp >= 8.5 ? 'Highest Impact' : imp >= 7 ? 'High Value' : 'Core Study';
                      return (
                        <div key={p.id || i} className="flex flex-col justify-between rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-surface)] p-4 hover:border-[var(--c-border-strong)] transition-all">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#19B8B5]/15 text-[10px] font-mono font-bold text-[#19B8B5]">P{i + 1}</span>
                                <span className="text-[13px] font-semibold text-[var(--c-text)] truncate">{p.area}</span>
                              </div>
                              <span className="rounded-md border border-[#19B8B5]/25 bg-[#19B8B5]/10 px-2 py-0.5 text-[10px] font-mono font-medium text-[#19B8B5] shrink-0">{badgeText}</span>
                            </div>
                            <p className="text-xs leading-relaxed text-[var(--c-text-2)]">{p.description}</p>
                          </div>
                          <div className="mt-3.5 flex items-center justify-between pt-2.5 border-t border-[var(--c-border-subtle)] text-[11px] font-mono">
                            <span className="text-[#19B8B5] flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#19B8B5]" /> Impact: <strong>{imp}/10</strong></span>
                            <span className="text-[#A78BFA] flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#A78BFA]" /> Effort: <strong>{eff}/10</strong></span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </Card>
        </motion.div>

        {report.questionReview.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <PanelHeader icon={MessageSquare} title="Question-by-Question Review" />
            <div className="mt-3 space-y-2">
              {report.questionReview.map((q: import('@/types').QuestionReview, i: number) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
                  <Card hover className="p-4" whileHover={{ y: -1 }}>
                    <div className="flex items-start gap-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--c-hover-overlay)] text-sm font-bold text-[var(--c-text)]">Q{i + 1}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <Badge color="secondary">{q.tag}</Badge>
                          <Badge>{q.responseTime}</Badge>
                          <span className="text-[10px] font-mono text-[var(--c-text-muted)]">difficulty {q.difficulty}/5</span>
                          <span className={`text-[10px] font-mono ${scoreColor(q.score)}`}>{q.score}/100</span>
                        </div>
                        <p className="text-[13px] leading-relaxed text-[var(--c-text)] line-clamp-2">{q.question}</p>
                        <p className="mt-2 text-[11px] leading-relaxed text-[var(--c-text-3)] italic">"{q.responseSnippet}"</p>
                        <div className="mt-2.5 flex gap-2 rounded-lg border border-[var(--c-border-subtle)] bg-[var(--c-surface)] p-2.5">
                          <Lightbulb className="mt-0.5 h-3 w-3 shrink-0 text-[#FBBF24]" />
                          <p className="text-[11px] leading-relaxed text-[var(--c-text-2)]">{q.feedback}</p>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <PanelHeader icon={Target} title="Practice Roadmap" />
          <div className="mt-3 relative">
            <div className="absolute left-[18px] top-2 bottom-2 w-px bg-gradient-to-b from-[#19B8B5]/30 via-[var(--c-border)] to-transparent" />
            <div className="space-y-3">
              {report.roadmap.map((item: import('@/types').RoadmapItem, i: number) => (
                <motion.div key={item.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06 }} className="relative flex gap-3">
                  <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#19B8B5]/25 bg-[var(--c-surface)] text-xs font-semibold text-[#19B8B5]">{i + 1}</div>
                  <Card hover className="flex-1 p-4" whileHover={{ y: -1 }}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-[13px] font-medium text-[var(--c-text)]">{item.title}</h4>
                          <Badge color={item.priority === 'high' ? 'critical' : 'warning'}>{item.priority}</Badge>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--c-text-2)]">{item.description}</p>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {item.resources.map((r: { label: string; type: string }) => <span key={r.label} className="inline-flex items-center gap-1 rounded-md border border-[var(--c-border-subtle)] bg-[var(--c-hover-overlay)] px-2 py-0.5 text-[10px] text-[var(--c-text-3)]">{r.label}</span>)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] font-mono text-[var(--c-text-muted)]"><Clock className="h-3 w-3" /> {item.estimatedTime}</div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="pt-2 pb-8">
          <Card glass className="flex flex-col items-center justify-between gap-3 p-5 sm:flex-row">
            <div>
              <h3 className="text-sm font-medium text-[var(--c-text)]">Run another session to track progress.</h3>
              <p className="mt-0.5 text-xs text-[var(--c-text-2)]">Compare scores across sessions and watch your indices improve.</p>
            </div>
            <Button size="md" onClick={handleRestart} className="group">New interview<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></Button>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

function IndexCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: typeof Target; color: string }) {
  return (
    <div className="bg-[var(--c-surface)] p-4">
      <div className="flex items-center gap-2 mb-2"><Icon className="h-3.5 w-3.5" style={{ color }} /><span className="label-mono">{label}</span></div>
      <div className="flex items-baseline gap-1"><AnimatedCounter value={value} className="text-2xl font-semibold tabular-nums" /><span className="text-xs font-mono text-[var(--c-text-muted)]">/100</span></div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--c-hover-overlay-strong)]">
        <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} whileInView={{ width: `${value}%` }} viewport={{ once: true }} transition={{ duration: 1, ease: 'easeOut' }} />
      </div>
    </div>
  );
}

function SkillAnalysisCard({ title, data, icon: Icon, accent, delay }: { title: string; data: FeedbackReport['technicalAnalysis']; icon: typeof Zap; accent: string; delay: number }) {
  const score = data?.score ?? 70;
  const color = score >= 80 ? C.success : score >= 65 ? C.primary : score >= 50 ? C.warning : C.critical;
  const highlights = data?.highlights ?? [];
  const gaps = data?.gaps ?? [];

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card className="h-full p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2"><Icon className="h-3.5 w-3.5" style={{ color: accent }} /><span className="label-mono">{title}</span></div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-semibold tabular-nums" style={{ color }}>{score}</span>
            <Badge color={score >= 72 ? 'success' : score >= 60 ? 'primary' : 'warning'}>{data?.rating ?? 'Competent'}</Badge>
          </div>
        </div>
        <div className="space-y-3">
          <div>
            <span className="label-mono text-[#6EE7B7]">Highlights</span>
            <ul className="mt-1.5 space-y-1.5">
              {highlights.length > 0 ? (
                highlights.map((h, i) => <li key={i} className="flex gap-2 text-[11px] leading-relaxed text-[var(--c-text-2)]"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#6EE7B7]" />{h}</li>)
              ) : (
                <li className="text-[11px] text-[var(--c-text-3)]">Solid core foundation demonstrated.</li>
              )}
            </ul>
          </div>
          <div>
            <span className="label-mono text-[#FBBF24]">Gaps</span>
            <ul className="mt-1.5 space-y-1.5">
              {gaps.length > 0 ? (
                gaps.map((g, i) => <li key={i} className="flex gap-2 text-[11px] leading-relaxed text-[var(--c-text-2)]"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[#FBBF24]" />{g}</li>)
              ) : (
                <li className="text-[11px] text-[var(--c-text-3)]">Continue practicing depth on complex tradeoffs.</li>
              )}
            </ul>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function CoachInsightCard({ insight, delay }: { insight: CoachInsight; delay: number }) {
  const typeKey = insight?.type ?? 'observation';
  const config = {
    strength: { icon: CheckCircle2, color: C.success, bg: 'rgba(110,231,183,0.06)', border: 'rgba(110,231,183,0.15)' },
    improvement: { icon: AlertTriangle, color: C.warning, bg: 'rgba(251,191,36,0.06)', border: 'rgba(251,191,36,0.15)' },
    observation: { icon: Eye, color: C.secondary, bg: 'rgba(103,232,249,0.06)', border: 'rgba(103,232,249,0.15)' },
  }[typeKey] || { icon: Eye, color: C.secondary, bg: 'rgba(103,232,249,0.06)', border: 'rgba(103,232,249,0.15)' };
  
  const Icon = config.icon;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <div className="h-full rounded-xl border p-4" style={{ background: config.bg, borderColor: config.border }}>
        <div className="flex items-center gap-2 mb-2"><Icon className="h-3.5 w-3.5" style={{ color: config.color }} /><span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: config.color }}>{typeKey}</span></div>
        <h4 className="text-[13px] font-medium text-[var(--c-text)]">{insight?.title ?? 'Observation'}</h4>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--c-text-2)]">{insight?.detail ?? ''}</p>
      </div>
    </motion.div>
  );
}

function PanelHeader({ icon: Icon, title }: { icon: typeof Award; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-[#19B8B5]" />
      <h2 className="text-base font-semibold text-[var(--c-text)]">{title}</h2>
      <div className="ml-2 h-px flex-1 bg-gradient-to-r from-[var(--c-border)] to-transparent" />
    </div>
  );
}

function LoadingState() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-5">
      <motion.div animate={{ scale: [1, 1.08, 1], opacity: [0.5, 1, 0.5] }} transition={{ duration: 2, repeat: Infinity }} className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#19B8B5] to-[#67E8F9]/60 shadow-glow-teal">
        <Brain className="h-7 w-7 text-[#07141D]" />
      </motion.div>
      <div className="text-center">
        <h2 className="text-sm font-semibold text-[var(--c-text)]">Generating evaluation report…</h2>
        <p className="mt-1.5 text-xs text-[var(--c-text-3)]">Analyzing responses across all dimensions.</p>
      </div>
      <div className="w-full max-w-sm space-y-2"><div className="skeleton h-3 w-full" /><div className="skeleton h-3 w-4/5" /><div className="skeleton h-3 w-3/5" /></div>
    </motion.div>
  );
}

function mergeTrends(report: FeedbackReport) {
  const conf = report.confidenceTrend ?? [];
  const comm = report.communicationTrend ?? [];
  if (!conf.length) {
    return [{ question: 'Q1', confidence: report.confidenceIndex ?? 70, communication: report.communicationIndex ?? 75 }];
  }
  return conf.map((c, i) => ({
    question: c?.question ?? `Q${i + 1}`,
    confidence: c?.score ?? 70,
    communication: comm[i]?.score ?? 75,
  }));
}
function verdictColor(verdict: string): string {
  switch (verdict) { case 'strong-hire': return 'bg-[#6EE7B7]'; case 'hire': return 'bg-[#19B8B5]'; case 'lean-hire': return 'bg-[#FBBF24]'; default: return 'bg-[#EF4444]'; }
}
function scoreColor(score: number): string {
  if (score >= 80) return 'text-[#6EE7B7]'; if (score >= 65) return 'text-[#19B8B5]'; if (score >= 50) return 'text-[#FBBF24]'; return 'text-[#EF4444]';
}
