import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, ArrowRight, Clock, CheckCircle2, Flag, X, AlertCircle,
  StickyNote, Trash2, FileText, Zap, Plus, Mic, MicOff, Volume2, VolumeX,
  Radio, ShieldAlert, Sparkles, MessageSquareCode, Users, Check, ChevronRight, ChevronLeft,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfidenceMeter, DifficultyIndicator } from '@/components/ui/Meters';
import { AIThinkingVisualization, AIModulePipeline } from '@/components/AIVisualization';
import { PanelMembers, DEFAULT_PANEL } from '@/components/PanelMembers';
import { useInterviewStore } from '@/store/interviewStore';
import { AI_MODULE_DEFS } from '@/services/interviewService';
import { useSessionSocket } from '@/lib/useSessionSocket';
import { useVoiceAssistant } from '@/lib/useVoiceAssistant';
import { formatTime } from '@/lib/utils';
import type { AIModule, InterviewerPersona } from '@/types';

const CLOSING_FAREWELLS = [
  {
    personaId: 'alex_tech',
    name: 'Alex Chen',
    role: 'Tech Lead',
    title: 'Principal Systems Architect',
    avatar: 'AC',
    color: '#19B8B5',
    message: "Thank you for your time and thoughtful responses today! You demonstrated solid technical depth and clear architectural reasoning throughout our discussion. It was a pleasure interviewing you. Best of luck with the next steps!",
    highlight: "Solid Technical Depth & Systems Architecture",
  },
  {
    personaId: 'sarah_pm',
    name: 'Sarah Jenkins',
    role: 'Product Manager',
    title: 'VP of Product Strategy',
    avatar: 'SJ',
    color: '#F59E0B',
    message: "Thanks so much for speaking with us! I really enjoyed our discussion, especially seeing how you connected technical choices with user impact and business tradeoffs during our follow-up challenge. Great job!",
    highlight: "User Impact & Product Tradeoffs",
  },
  {
    personaId: 'david_hm',
    name: 'David Vance',
    role: 'Hiring Manager',
    title: 'Director of Engineering',
    avatar: 'DV',
    color: '#3B82F6',
    message: "Thank you! It was great learning about your engineering background, leadership philosophy, and ownership mindset. The team will debrief and compile our final assessment shortly. Wishing you the best!",
    highlight: "Ownership Mindset & Leadership",
  },
  {
    personaId: 'elena_cx',
    name: 'Elena Rostova',
    role: 'Reliability & Ops',
    title: 'Lead Reliability Architect',
    avatar: 'ER',
    color: '#EC4899',
    message: "Thanks for your time! Great job addressing system resilience, failure modes, and operational edge cases. You gave the panel a lot of strong data to review. Take care!",
    highlight: "Resilience & Operational Edge Cases",
  },
];

export function InterviewPage() {
  const navigate = useNavigate();
  const store = useInterviewStore();
  const {
    sessionId, config, questions, panelMembers, responses, notes, currentQuestionIndex, startedAt,
    durationSeconds, aiModules, confidenceScore, difficultyLevel, isAIThinking,
    followUpActive, followUpQuestion, challengingPersona, isVague, isContradictory,
    submitAnswer, advanceToNextQuestion, triggerFollowUp, dismissFollowUp, addNote,
    deleteNote, setAIThinking, activateModule, updateModuleProgress, completeAllModules,
    setDuration, finishSession, reset,
  } = store;

  const [answer, setAnswer] = useState('');
  const [answerStartTime, setAnswerStartTime] = useState<number>(Date.now());
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [activeModuleLabel, setActiveModuleLabel] = useState<string | null>(null);
  const [moduleProgress, setModuleProgress] = useState(0);
  const [noteInput, setNoteInput] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [handsFreeVoice, setHandsFreeVoice] = useState(false);

  const [followupAnswer, setFollowupAnswer] = useState('');
  const [followupStartTime, setFollowupStartTime] = useState<number>(Date.now());

  // Closing Stage States
  const [isClosingStage, setIsClosingStage] = useState(false);
  const [activeClosingIndex, setActiveClosingIndex] = useState(0);

  // Voice Assistant Hook
  const voice = useVoiceAssistant({
    onTranscriptChange: (text) => {
      if (followUpActive) {
        setFollowupAnswer(text);
      } else {
        setAnswer(text);
      }
    },
  });

  useSessionSocket(sessionId, (event) => {
    const def = AI_MODULE_DEFS.find((d) => d.module === event.module);
    if (event.type === 'module_start') {
      activateModule(event.module as AIModule);
      setActiveModuleLabel(def?.label ?? event.module);
      setModuleProgress(0);
    } else if (event.type === 'module_progress') {
      updateModuleProgress(event.module as AIModule, event.progress);
      setModuleProgress(event.progress);
    } else if (event.type === 'module_complete') {
      updateModuleProgress(event.module as AIModule, 100);
      setModuleProgress(100);
    }
  });

  useEffect(() => { if (!config || !startedAt) navigate('/setup'); }, [config, startedAt, navigate]);

  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => setDuration(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(id);
  }, [startedAt, setDuration]);

  const currentQuestion = questions[currentQuestionIndex];
  const activePersona = isClosingStage
    ? DEFAULT_PANEL.find((p) => p.id === CLOSING_FAREWELLS[activeClosingIndex].personaId) || DEFAULT_PANEL[0]
    : currentQuestion?.interviewerPersona || DEFAULT_PANEL[0];

  // Auto-speak new question when loaded if voice mode is on
  useEffect(() => {
    setAnswerStartTime(Date.now());
    setAnswer('');
    if (currentQuestion && handsFreeVoice && !isClosingStage) {
      voice.speak(currentQuestion.text, currentQuestion.interviewerPersona);
    }
  }, [currentQuestionIndex]);

  // Auto-speak follow-up question when triggered
  useEffect(() => {
    if (followUpActive && followUpQuestion && handsFreeVoice && !isClosingStage) {
      voice.speak(followUpQuestion, challengingPersona || DEFAULT_PANEL[1]);
    }
  }, [followUpActive, followUpQuestion]);

  const currentResponse = responses.find((r: import('@/types').QAResponse) => r.questionIndex === currentQuestionIndex);
  const hasAnswered = !!currentResponse;
  const isLastQuestion = currentQuestionIndex >= questions.length - 1;
  const answeredCount = responses.length;
  const allAnswered = answeredCount >= questions.length;

  const resetThinkingUi = useCallback(() => {
    setAIThinking(false);
    setActiveModuleLabel(null);
    setModuleProgress(0);
  }, [setAIThinking]);

  useEffect(() => {
    if (followUpActive) {
      setFollowupStartTime(Date.now());
      setFollowupAnswer('');
    }
  }, [followUpActive]);

  const handleSubmit = async () => {
    if (!answer.trim() || isAIThinking) return;
    voice.stopListening();
    voice.interrupt();
    setSubmitError(null);
    setAIThinking(true);
    const duration = Math.max(1, Math.round((Date.now() - answerStartTime) / 1000));
    try {
      await submitAnswer(answer.trim(), duration);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong submitting your answer.');
    } finally {
      resetThinkingUi();
    }
  };

  const handleFollowupSubmit = async () => {
    if (!followupAnswer.trim() || isAIThinking) return;
    voice.stopListening();
    voice.interrupt();
    setSubmitError(null);
    setAIThinking(true);
    const duration = Math.max(1, Math.round((Date.now() - followupStartTime) / 1000));
    try {
      await submitAnswer(followupAnswer.trim(), duration, true);
      dismissFollowUp();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong evaluating the follow-up answer.');
    } finally {
      resetThinkingUi();
    }
  };

  const handleAdvance = async () => {
    voice.stopListening();
    voice.interrupt();

    if (isLastQuestion) {
      // Enter Closing / Farewell Stage
      setIsClosingStage(true);
      setActiveClosingIndex(0);
      const firstFarewell = CLOSING_FAREWELLS[0];
      voice.speak(firstFarewell.message, DEFAULT_PANEL[0]);
      return;
    }

    setAIThinking(true);
    setSubmitError(null);
    try {
      dismissFollowUp();
      await advanceToNextQuestion();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not load the next question.');
    } finally {
      resetThinkingUi();
    }
  };

  const handleStartClosing = () => {
    voice.stopListening();
    voice.interrupt();
    setIsClosingStage(true);
    setActiveClosingIndex(0);
    const firstFarewell = CLOSING_FAREWELLS[0];
    voice.speak(firstFarewell.message, DEFAULT_PANEL[0]);
  };

  const handleSelectClosingPersona = (index: number) => {
    voice.interrupt();
    setActiveClosingIndex(index);
    const farewell = CLOSING_FAREWELLS[index];
    const persona = DEFAULT_PANEL.find((p) => p.id === farewell.personaId) || DEFAULT_PANEL[index];
    voice.speak(farewell.message, persona);
  };

  const handleEnd = async () => {
    voice.stopListening();
    voice.interrupt();
    setSubmitError(null);
    setAIThinking(true);
    try {
      await finishSession();
      navigate('/feedback');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not generate the report.');
    } finally {
      resetThinkingUi();
    }
  };

  const handleExit = () => {
    voice.stopListening();
    voice.interrupt();
    reset();
    navigate('/');
  };

  const handleAddNote = () => { const text = noteInput.trim(); if (!text) return; addNote(text); setNoteInput(''); };

  if (!config || !currentQuestion) return null;
  const progressPct = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-[var(--c-bg)]">
      <AmbientBackground variant="subtle" neural={false} />

      {/* COLUMN 1: LEFT RAIL TIMELINE (FIXED 240px) */}
      <aside className="relative z-20 hidden w-60 shrink-0 flex-col border-r border-[var(--c-border-subtle)] bg-[var(--c-surface)]/80 backdrop-blur-xl lg:flex h-full">
        <div className="border-b border-[var(--c-border-subtle)] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <Logo size={26} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-[var(--c-text)]">InterviewIQ</div>
              <div className="flex items-center gap-1.5 text-[10px] text-[#19B8B5]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#19B8B5] animate-pulse-soft" /> Session active
              </div>
            </div>
          </div>
        </div>

        <div className="border-b border-[var(--c-border-subtle)] px-4 py-3.5">
          <span className="label-mono">Interview Timeline</span>
          <div className="mt-3 space-y-1.5">
            {questions.map((q: import('@/types').InterviewQuestion, i: number) => {
              const answered = responses.some((r: import('@/types').QAResponse) => r.questionIndex === i);
              const isCurrent = i === currentQuestionIndex;
              return (
                <div key={q.id} className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${isCurrent && !isClosingStage ? 'bg-[var(--c-hover-overlay-strong)] border border-[var(--c-border-subtle)]' : ''}`}>
                  <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-mono ${answered ? 'bg-[#19B8B5]/15 text-[#19B8B5]' : isCurrent ? 'bg-[#67E8F9]/15 text-[#67E8F9]' : 'bg-[var(--c-hover-overlay)] text-[var(--c-text-muted)]'}`}>
                    {answered ? <CheckCircle2 className="h-3 w-3" /> : i + 1}
                  </div>
                  <span className={`text-xs truncate flex-1 ${isCurrent && !isClosingStage ? 'text-[var(--c-text)] font-medium' : answered ? 'text-[var(--c-text-2)]' : 'text-[var(--c-text-3)]'}`}>{q.tag}</span>
                  {isCurrent && !isClosingStage && <span className="h-1.5 w-1.5 rounded-full bg-[#67E8F9] animate-pulse-soft" />}
                </div>
              );
            })}

            {/* Closing Stage Milestone */}
            <div className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${isClosingStage ? 'bg-[#19B8B5]/15 border border-[#19B8B5]/30' : ''}`}>
              <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-mono ${isClosingStage ? 'bg-[#19B8B5] text-[#07141D] font-bold' : 'bg-[var(--c-hover-overlay)] text-[var(--c-text-muted)]'}`}>
                {isClosingStage ? <Sparkles className="h-3 w-3" /> : '★'}
              </div>
              <span className={`text-xs truncate flex-1 ${isClosingStage ? 'text-[#19B8B5] font-semibold' : 'text-[var(--c-text-3)]'}`}>Panel Wrap-Up</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto border-b border-[var(--c-border-subtle)] px-4 py-3.5">
          <span className="label-mono">AI Pipeline</span>
          <div className="mt-3"><AIModulePipeline modules={aiModules} /></div>
        </div>

        <div className="p-3.5">
          <Button variant="outline" size="sm" className="w-full" onClick={() => setShowEndConfirm(true)}>
            <Flag className="h-3.5 w-3.5" /> End &amp; evaluate
          </Button>
        </div>
      </aside>

      {/* WRAPPER FOR CENTER WORKSPACE & RIGHT ANALYTICS */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        
        {/* TOP NAVBAR */}
        <div className="flex items-center justify-between border-b border-[var(--c-border-subtle)] bg-[var(--c-surface)]/60 px-6 py-3 backdrop-blur-xl shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={handleExit} className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-text-3)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] transition-colors">
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs md:text-sm">
              <span className="font-semibold text-[var(--c-text)] truncate">{config.targetRole}</span>
              <span className="text-[var(--c-text-muted)]">·</span>
              <Badge color="primary">{config.interviewType.replace('-', ' ')}</Badge>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-[var(--c-border)] bg-[var(--c-hover-overlay)] px-3 py-1.5">
              <Clock className="h-3.5 w-3.5 text-[var(--c-text-3)]" />
              <span className="font-mono text-xs md:text-sm tabular-nums text-[var(--c-text)]">{formatTime(durationSeconds)}</span>
            </div>
            <button onClick={() => setShowNotes((v) => !v)} className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${showNotes ? 'bg-[#19B8B5]/12 text-[#19B8B5]' : 'text-[var(--c-text-3)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)]'}`} aria-label="Toggle notes">
              <StickyNote className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* PROGRESS BAR */}
        <div className="h-1 bg-[var(--c-hover-overlay-strong)] shrink-0">
          <motion.div className="h-full bg-gradient-to-r from-[#19B8B5] to-[#67E8F9]" animate={{ width: `${isClosingStage ? 100 : progressPct}%` }} transition={{ duration: 0.4 }} />
        </div>

        {/* HORIZONTAL SPLIT: CENTER WORKSPACE + RIGHT PANEL */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          
          {/* COLUMN 2: CENTER WORKSPACE */}
          <main className="flex-1 overflow-y-auto px-6 py-6 min-w-0">
            <div className="mx-auto max-w-3xl space-y-6">

              {/* MANDATORY AI DISCLOSURE NOTICE */}
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-300 shadow-sm backdrop-blur-sm">
                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                <span className="leading-snug">
                  <strong>AI Interaction Disclosure ⚠️:</strong> You are interacting with an autonomous multi-persona AI interview panel. All questions, voices, follow-ups, and evaluations are AI-generated in real time.
                </span>
              </div>

              {/* AI INTERVIEWER PANEL VISUALIZATION */}
              <PanelMembers
                panelMembers={panelMembers || DEFAULT_PANEL}
                activePersonaId={
                  isClosingStage
                    ? CLOSING_FAREWELLS[activeClosingIndex].personaId
                    : followUpActive
                    ? (challengingPersona?.id || 'sarah_pm')
                    : (currentQuestion.interviewerPersona?.id || 'alex_tech')
                }
                isSpeaking={voice.isSpeaking}
                isListening={voice.isListening}
              />

              {/* VOICE CONTROLS & STATUS BAR */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--c-border-subtle)] bg-[var(--c-surface)]/70 px-4 py-2.5 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      const next = !handsFreeVoice;
                      setHandsFreeVoice(next);
                      if (next) {
                        if (isClosingStage) {
                          voice.speak(CLOSING_FAREWELLS[activeClosingIndex].message, activePersona);
                        } else {
                          voice.speak(followUpActive && followUpQuestion ? followUpQuestion : currentQuestion.text, activePersona);
                        }
                      } else {
                        voice.interrupt();
                      }
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                      handsFreeVoice
                        ? 'bg-[#19B8B5]/15 text-[#19B8B5] border border-[#19B8B5]/30 shadow-glow-teal'
                        : 'bg-[var(--c-card)] text-[var(--c-text-2)] border border-[var(--c-border)] hover:text-[var(--c-text)]'
                    }`}
                  >
                    <Radio className={`h-3.5 w-3.5 ${handsFreeVoice ? 'animate-pulse text-[#19B8B5]' : ''}`} />
                    <span>Voice Mode: <strong>{handsFreeVoice ? 'ON' : 'OFF'}</strong></span>
                  </button>

                  {!isClosingStage && (
                    <button
                      onClick={() => voice.toggleListening(answer)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                        voice.isListening
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-sm'
                          : 'bg-[var(--c-card)] text-[var(--c-text-2)] border border-[var(--c-border)] hover:text-[var(--c-text)]'
                      }`}
                    >
                      {voice.isListening ? (
                        <>
                          <Mic className="h-3.5 w-3.5 text-rose-400 animate-pulse" />
                          <span>Listening…</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" />
                          <span>Click Mic to Speak</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* Text to Speech Speaker Button */}
                  <button
                    onClick={() => {
                      if (voice.isSpeaking) {
                        voice.interrupt();
                      } else {
                        if (isClosingStage) {
                          voice.speak(CLOSING_FAREWELLS[activeClosingIndex].message, activePersona);
                        } else {
                          voice.speak(followUpActive && followUpQuestion ? followUpQuestion : currentQuestion.text, activePersona);
                        }
                      }
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                      voice.isSpeaking
                        ? 'bg-[#19B8B5]/20 text-[#19B8B5] border border-[#19B8B5]/40'
                        : 'bg-[var(--c-card)] text-[var(--c-text-2)] border border-[var(--c-border)] hover:text-[var(--c-text)]'
                    }`}
                  >
                    {voice.isSpeaking ? <Volume2 className="h-3.5 w-3.5 animate-pulse" /> : <VolumeX className="h-3.5 w-3.5" />}
                    <span>{voice.isSpeaking ? 'Stop Audio' : isClosingStage ? 'Listen to Farewell' : 'Listen to Question'}</span>
                  </button>

                  {/* Audio Speaker Test Button */}
                  <button
                    onClick={() => voice.testAudio()}
                    className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-mono text-[var(--c-text-3)] border border-[var(--c-border)] bg-[var(--c-card)] hover:text-[#19B8B5] hover:border-[#19B8B5]/40 transition-all"
                    title="Play test audio tone and voice greeting"
                  >
                    <span>Test Audio</span>
                  </button>
                </div>

                {/* Instant Interrupt Button when AI is speaking */}
                {voice.isSpeaking && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    onClick={() => voice.interrupt()}
                    className="flex items-center gap-1.5 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/30 px-3 py-1 text-xs font-mono font-medium text-[#EF4444] hover:bg-[#EF4444]/25 transition-all"
                  >
                    <span>Interrupt Interviewer</span>
                  </motion.button>
                )}
              </div>

              {submitError && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5 rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/8 px-4 py-3 text-sm text-[#EF4444]">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {submitError}
                </motion.div>
              )}

              {/* ========================================================================= */}
              {/* STAGE 1: LIVE CLOSING & FAREWELL REMARKS (NO CANDIDATE RESPONSE REQUIRED) */}
              {/* ========================================================================= */}
              {isClosingStage ? (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-5 rounded-2xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-6 md:p-8 shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--c-border-subtle)] pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#19B8B5]/15 text-[#19B8B5]">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[var(--c-text)]">Interview Panel Closing Remarks</h3>
                        <p className="text-xs text-[var(--c-text-3)]">The panel is sharing their final thank-you &amp; observations.</p>
                      </div>
                    </div>

                    <span className="rounded-full bg-[#19B8B5]/12 border border-[#19B8B5]/25 px-3 py-1 text-[11px] font-mono text-[#19B8B5] font-semibold">
                      Wrap-Up Stage ({activeClosingIndex + 1}/4)
                    </span>
                  </div>

                  {/* Panel Member Switcher Tabs */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CLOSING_FAREWELLS.map((farewell, idx) => {
                      const isSelected = idx === activeClosingIndex;
                      const isSpeakingNow = isSelected && voice.isSpeaking;
                      return (
                        <button
                          key={farewell.personaId}
                          onClick={() => handleSelectClosingPersona(idx)}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'bg-[var(--c-surface)] border-[#19B8B5] shadow-glow-teal ring-1 ring-[#19B8B5]/30'
                              : 'bg-[var(--c-surface)]/50 border-[var(--c-border-subtle)] hover:border-[var(--c-border)] opacity-70 hover:opacity-100'
                          }`}
                        >
                          <div
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white shadow-sm"
                            style={{ backgroundColor: farewell.color }}
                          >
                            {farewell.avatar}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[var(--c-text)] truncate">{farewell.name.split(' ')[0]}</div>
                            <div className="text-[10px] text-[var(--c-text-3)] truncate">{farewell.role}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Showcase Active Panel Member Farewell Card */}
                  <AnimatePresence mode="wait">
                    {(() => {
                      const activeFarewell = CLOSING_FAREWELLS[activeClosingIndex];
                      const activeColor = activeFarewell.color || '#19B8B5';
                      return (
                        <motion.div
                          key={activeFarewell.personaId}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          transition={{ duration: 0.25 }}
                          className="rounded-2xl border p-6 space-y-4"
                          style={{
                            backgroundColor: `${activeColor}06`,
                            borderColor: `${activeColor}30`,
                          }}
                        >
                          {/* Active Interviewer Header */}
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div
                                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-md ring-2 ring-white/10"
                                style={{ backgroundColor: activeColor }}
                              >
                                {activeFarewell.avatar}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-base font-bold text-[var(--c-text)]">{activeFarewell.name}</span>
                                  <span
                                    className="text-[11px] font-mono px-2 py-0.5 rounded-md font-semibold"
                                    style={{ backgroundColor: `${activeColor}20`, color: activeColor }}
                                  >
                                    {activeFarewell.role}
                                  </span>
                                </div>
                                <p className="text-xs text-[var(--c-text-3)]">{activeFarewell.title}</p>
                              </div>
                            </div>

                            {/* Listen Button */}
                            <button
                              onClick={() => {
                                if (voice.isSpeaking) {
                                  voice.interrupt();
                                } else {
                                  voice.speak(activeFarewell.message, activePersona);
                                }
                              }}
                              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                                voice.isSpeaking
                                  ? 'bg-[#19B8B5] text-[#07141D] shadow-glow-teal animate-pulse'
                                  : 'bg-[var(--c-surface)] text-[var(--c-text)] border border-[var(--c-border)] hover:border-[#19B8B5]/50'
                              }`}
                            >
                              {voice.isSpeaking ? (
                                <>
                                  <Volume2 className="h-4 w-4 animate-bounce" />
                                  <span>Speaking… (Stop)</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="h-4 w-4" style={{ color: activeColor }} />
                                  <span>🔊 Listen to {activeFarewell.name.split(' ')[0]}</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Farewell Message Callout */}
                          <div className="rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-4 text-sm md:text-base leading-relaxed text-[var(--c-text)] font-medium shadow-sm">
                            "{activeFarewell.message}"
                          </div>

                          {/* Highlight badge */}
                          <div className="flex items-center gap-2 text-xs font-mono text-[var(--c-text-2)]">
                            <span className="h-2 w-2 rounded-full bg-[#6EE7B7]" />
                            <span>Panel Focus: <strong>{activeFarewell.highlight}</strong></span>
                          </div>
                        </motion.div>
                      );
                    })()}
                  </AnimatePresence>

                  {/* Navigation & Generate Report Trigger */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={activeClosingIndex === 0}
                        onClick={() => handleSelectClosingPersona(activeClosingIndex - 1)}
                      >
                        <ChevronLeft className="h-4 w-4" /> Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={activeClosingIndex === CLOSING_FAREWELLS.length - 1}
                        onClick={() => handleSelectClosingPersona(activeClosingIndex + 1)}
                      >
                        Next Interviewer <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Primary Report Action */}
                    <Button
                      size="md"
                      onClick={handleEnd}
                      disabled={isAIThinking}
                      className="group bg-gradient-to-r from-[#19B8B5] to-[#67E8F9] text-[#07141D] font-bold shadow-glow-teal px-6 py-2.5"
                    >
                      {isAIThinking ? 'Synthesizing Evaluation…' : 'Generate Full AI Report'}
                      {!isAIThinking && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
                    </Button>
                  </div>
                </motion.div>
              ) : (
                /* ========================================================================= */
                /* STAGE 2: ACTIVE QUESTION & ANSWER INTERACTION                             */
                /* ========================================================================= */
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="label-mono text-xs">Question {String(currentQuestionIndex + 1).padStart(2, '0')} of {questions.length}</span>
                      <Badge color="secondary">{currentQuestion.tag}</Badge>
                    </div>
                    <DifficultyIndicator level={difficultyLevel} compact />
                  </div>

                  {/* QUESTION CARD WITH ACTIVE INTERVIEWER PERSONA */}
                  <motion.div key={currentQuestion.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="w-full rounded-2xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-6 shadow-card">
                    {/* Persona Header */}
                    <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--c-border-subtle)]">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-md ring-2 ring-white/10"
                          style={{ backgroundColor: activePersona.color || '#19B8B5' }}
                        >
                          {activePersona.avatar || activePersona.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[var(--c-text)]">{activePersona.name}</span>
                            <span
                              className="text-[10px] font-mono px-2 py-0.5 rounded-md font-semibold"
                              style={{ backgroundColor: `${activePersona.color || '#19B8B5'}20`, color: activePersona.color || '#19B8B5' }}
                            >
                              {activePersona.role}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--c-text-3)]">{activePersona.title}</p>
                        </div>
                      </div>

                      {/* High-visibility Speaker Button */}
                      <button
                        onClick={() => {
                          if (voice.isSpeaking) {
                            voice.interrupt();
                          } else {
                            voice.speak(currentQuestion.text, activePersona);
                          }
                        }}
                        className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                          voice.isSpeaking
                            ? 'bg-[#19B8B5] text-[#07141D] shadow-glow-teal animate-pulse'
                            : 'bg-[var(--c-surface)] text-[var(--c-text)] border border-[var(--c-border)] hover:border-[#19B8B5]/50 hover:bg-[#19B8B5]/10'
                        }`}
                        title="Listen to question audio"
                      >
                        {voice.isSpeaking ? (
                          <>
                            <Volume2 className="h-4 w-4 animate-bounce" />
                            <span>Speaking… (Click to Stop)</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-4 w-4 text-[#19B8B5]" />
                            <span>🔊 Listen to {activePersona.name.split(' ')[0]}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-base md:text-lg leading-relaxed text-[var(--c-text)] font-medium">{currentQuestion.text}</p>
                  </motion.div>

                  {/* RESPONSE AREA */}
                  {hasAnswered ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="label-mono">Your answer</span>
                        <span className="text-xs font-mono text-[var(--c-text-muted)]">· {formatTime(currentResponse?.durationSeconds ?? 0)}</span>
                      </div>
                      <div className="rounded-2xl border border-[var(--c-border-subtle)] bg-[var(--c-surface)] p-5">
                        <p className="text-base leading-relaxed text-[var(--c-text-2)]">{currentResponse?.answer}</p>
                      </div>

                      {isAIThinking && (
                        <div className="rounded-2xl border border-[var(--c-border-subtle)] bg-[var(--c-surface)] p-5">
                          <AIThinkingVisualization activeModule={activeModuleLabel} progress={moduleProgress} isThinking={isAIThinking} />
                        </div>
                      )}

                      {/* SMART CROSS-EXAMINATION & ADAPTIVE FOLLOW-UP SECTION */}
                      <AnimatePresence>
                        {followUpActive && followUpQuestion && !isAIThinking && (
                          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4 rounded-2xl border border-[#F59E0B]/35 bg-[#F59E0B]/5 p-6 shadow-card">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                                  style={{ backgroundColor: challengingPersona?.color || '#F59E0B' }}
                                >
                                  {challengingPersona?.avatar || 'SJ'}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-[var(--c-text)]">{challengingPersona?.name || 'Sarah Jenkins'}</span>
                                    <span
                                      className="text-[10px] font-mono px-2 py-0.5 rounded font-semibold"
                                      style={{ backgroundColor: `${challengingPersona?.color || '#F59E0B'}25`, color: challengingPersona?.color || '#F59E0B' }}
                                    >
                                      {challengingPersona?.role || 'Product Manager'} Intervening
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-[var(--c-text-3)]">Cross-Examination Follow-Up</span>
                                </div>
                              </div>

                              <button
                                onClick={() => {
                                  if (voice.isSpeaking) {
                                    voice.interrupt();
                                  } else {
                                    voice.speak(followUpQuestion, challengingPersona || DEFAULT_PANEL[1]);
                                  }
                                }}
                                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                                  voice.isSpeaking
                                    ? 'bg-[#F59E0B] text-black font-bold animate-pulse'
                                    : 'bg-[var(--c-surface)] text-[var(--c-text)] border border-[var(--c-border)] hover:text-[#F59E0B]'
                                }`}
                              >
                                <Volume2 className="h-4 w-4" />
                                <span>{voice.isSpeaking ? 'Stop Audio' : '🔊 Listen to Follow-Up'}</span>
                              </button>
                            </div>

                            {/* Vagueness / Contradiction feedback notice */}
                            {(isVague || isContradictory) && (
                              <div className="flex items-center gap-2 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/25 p-3 text-xs text-[#F59E0B]">
                                <ShieldAlert className="h-4 w-4 shrink-0" />
                                <span>
                                  {isContradictory
                                    ? 'The panel noticed a potential contradiction in your previous reasoning.'
                                    : 'The panel is probing for concrete implementation depth, metrics, or customer impact.'}
                                </span>
                              </div>
                            )}

                            <p className="text-base font-medium text-[var(--c-text)] leading-relaxed">{followUpQuestion}</p>

                            {/* Mic Error Notice if any */}
                            {voice.micError && (
                              <div className="flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/30 p-2.5 text-xs text-amber-300">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{voice.micError}</span>
                              </div>
                            )}

                            <div className="mt-3 rounded-xl border border-[var(--c-border)] bg-[var(--c-card)] focus-within:border-[#F59E0B]/50 focus-within:ring-2 focus-within:ring-[#F59E0B]/15 transition-all">
                              <textarea
                                value={followupAnswer}
                                onChange={(e) => setFollowupAnswer(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleFollowupSubmit(); } }}
                                rows={4}
                                autoFocus
                                placeholder="Address the panel's challenge here (or click Speak below to dictate)…"
                                className="w-full resize-none bg-transparent px-4 py-3 text-sm text-[var(--c-text)] placeholder:text-[var(--c-text-muted)] focus:outline-none"
                              />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => voice.toggleListening(followupAnswer)}
                                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                                    voice.isListening
                                      ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30 ring-2 ring-rose-400 animate-pulse'
                                      : 'bg-[var(--c-surface)] text-[var(--c-text)] border border-[var(--c-border)] hover:border-emerald-500/50 hover:bg-emerald-500/10'
                                  }`}
                                >
                                  {voice.isListening ? (
                                    <>
                                      <Mic className="h-4 w-4 animate-bounce text-white" />
                                      <span>Recording Voice… (Click to Stop)</span>
                                      <span className="flex gap-0.5 items-end h-3">
                                        <span className="w-1 bg-white animate-bounce h-2" />
                                        <span className="w-1 bg-white animate-bounce h-3 delay-75" />
                                        <span className="w-1 bg-white animate-bounce h-2 delay-150" />
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Mic className="h-4 w-4 text-emerald-400" />
                                      <span>🎙️ Speak Follow-up (Mic)</span>
                                    </>
                                  )}
                                </button>
                                <Button variant="outline" size="sm" onClick={handleAdvance}>Skip follow-up</Button>
                              </div>

                              <Button size="sm" onClick={handleFollowupSubmit} disabled={!followupAnswer.trim() || isAIThinking} className="group">
                                Submit follow-up <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                              </Button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* NAVIGATION CONTROLS WHEN NOT IN FOLLOW-UP */}
                      {!isAIThinking && !followUpActive && (
                        <div className="flex items-center justify-between pt-2">
                          <span className="text-xs text-[var(--c-text-3)]">{isLastQuestion ? 'All questions answered.' : 'Answer evaluated.'}</span>
                          {!isLastQuestion ? (
                            <Button size="md" onClick={handleAdvance} className="group">Next question<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Button>
                          ) : (
                            <Button size="md" onClick={handleStartClosing} className="group bg-gradient-to-r from-[#19B8B5] to-[#67E8F9] text-[#07141D] font-bold shadow-glow-teal">
                              Wrap up &amp; Hear Panel Remarks <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </Button>
                          )}
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="label-mono">Your response</span>
                        <span className="text-xs font-mono text-[var(--c-text-muted)]">Type or speak your answer</span>
                      </div>

                      {/* Mic Error Notice if permission denied */}
                      {voice.micError && (
                        <div className="flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/30 p-3 text-xs text-amber-300">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>{voice.micError}</span>
                        </div>
                      )}

                      <div className={`rounded-2xl border bg-[var(--c-surface)] transition-all ${
                        voice.isListening
                          ? 'border-emerald-500/60 ring-2 ring-emerald-500/20 shadow-glow-teal'
                          : 'border-[var(--c-border)] focus-within:border-[#19B8B5]/50 focus-within:ring-2 focus-within:ring-[#19B8B5]/15'
                      }`}>
                        <textarea
                          value={answer}
                          onChange={(e) => setAnswer(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
                          rows={6}
                          autoFocus
                          placeholder="Type your answer here or click 'Speak Answer' below to dictate with your voice. Think out loud…"
                          className="w-full resize-none bg-transparent px-5 py-4 text-base text-[var(--c-text)] placeholder:text-[var(--c-text-muted)] focus:outline-none"
                        />

                        {/* Live Speaking Indicator banner inside textarea box */}
                        {voice.isListening && (
                          <div className="flex items-center justify-between border-t border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-400">
                            <div className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                              <span className="font-semibold">Microphone active — Dictating in real time…</span>
                            </div>
                            <span className="font-mono text-[10px] text-emerald-300">Click Stop Recording when done</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => voice.toggleListening(answer)}
                            className={`flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                              voice.isListening
                                ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30 ring-2 ring-rose-400 animate-pulse'
                                : 'bg-gradient-to-r from-[#19B8B5]/20 to-[#67E8F9]/20 text-[#19B8B5] border border-[#19B8B5]/40 hover:bg-[#19B8B5]/30 shadow-sm'
                            }`}
                          >
                            {voice.isListening ? (
                              <>
                                <Mic className="h-4 w-4 animate-bounce text-white" />
                                <span>Stop Recording</span>
                                <span className="flex gap-0.5 items-end h-3">
                                  <span className="w-1 bg-white animate-bounce h-2" />
                                  <span className="w-1 bg-white animate-bounce h-3 delay-75" />
                                  <span className="w-1 bg-white animate-bounce h-2 delay-150" />
                                </span>
                              </>
                            ) : (
                              <>
                                <Mic className="h-4 w-4 text-[#19B8B5]" />
                                <span>🎙️ Speak Answer (Mic)</span>
                              </>
                            )}
                          </button>

                          <span className="hidden md:inline text-xs font-mono text-[var(--c-text-muted)]">Enter to submit · Shift+Enter for new line</span>
                        </div>

                        <Button size="md" onClick={handleSubmit} disabled={!answer.trim() || isAIThinking} className="group px-6">
                          {isAIThinking ? 'Evaluating…' : 'Submit Answer'}
                          {!isAIThinking && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </>
              )}

            </div>
          </main>

          {/* COLUMN 3: RIGHT PANEL (FIXED WIDTH 380px) */}
          <AnimatePresence>
            {showNotes ? (
              <NotesPanel notes={notes} noteInput={noteInput} setNoteInput={setNoteInput} onAdd={handleAddNote} onDelete={deleteNote} onClose={() => setShowNotes(false)} />
            ) : (
              <LiveAnalyticsPanel confidenceScore={confidenceScore} durationSeconds={durationSeconds} answeredCount={answeredCount} totalQuestions={questions.length} />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* CONFIRM END DIALOG */}
      <AnimatePresence>
        {showEndConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="w-full max-w-md rounded-2xl border border-[var(--c-border)] bg-[var(--c-card)] p-6 shadow-card">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/12 text-[#F59E0B]"><AlertCircle className="h-5 w-5" /></div>
                <div>
                  <h3 className="text-base font-semibold text-[var(--c-text)]">End Interview Early?</h3>
                  <p className="mt-0.5 text-xs text-[var(--c-text-3)]">You answered {answeredCount} of {questions.length} questions.</p>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-[var(--c-text-2)]">Ending now will conclude the session with the AI panel and generate your final evaluation report based on your answered questions.</p>
              <div className="mt-6 flex items-center justify-end gap-2.5">
                <Button variant="ghost" size="sm" onClick={() => setShowEndConfirm(false)}>Continue interview</Button>
                <Button size="sm" onClick={() => { setShowEndConfirm(false); handleStartClosing(); }}>Wrap up &amp; Hear Panel</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotesPanel({
  notes, noteInput, setNoteInput, onAdd, onDelete, onClose,
}: {
  notes: import('@/types').InterviewNote[];
  noteInput: string;
  setNoteInput: (v: string) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <aside className="relative z-20 hidden w-[380px] shrink-0 flex-col border-l border-[var(--c-border-subtle)] bg-[var(--c-surface)]/80 backdrop-blur-xl xl:flex h-full">
      <div className="flex items-center justify-between border-b border-[var(--c-border-subtle)] px-5 py-4">
        <div className="flex items-center gap-2"><StickyNote className="h-4 w-4 text-[#19B8B5]" /><span className="text-xs font-semibold uppercase tracking-wider text-[var(--c-text-3)]">Scratchpad</span></div>
        <button onClick={onClose} className="text-[var(--c-text-muted)] hover:text-[var(--c-text)] transition-colors"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-[var(--c-text-muted)]">
            <FileText className="h-8 w-8 mb-2 opacity-40 text-[#19B8B5]" />
            <span>No notes yet. Jot down system design thoughts, algorithm steps, or key numbers.</span>
          </div>
        ) : (
          notes.map((n: import('@/types').InterviewNote) => (
            <div key={n.id} className="group relative rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-3 text-xs leading-relaxed text-[var(--c-text-2)] shadow-sm">
              <p className="whitespace-pre-wrap pr-6">{n.text}</p>
              <button onClick={() => onDelete(n.id)} className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 text-[var(--c-text-muted)] hover:text-[#EF4444] transition-all"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))
        )}
      </div>
      <div className="border-t border-[var(--c-border-subtle)] p-3.5 bg-[var(--c-surface)]">
        <div className="flex gap-2">
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onAdd(); } }}
            placeholder="Add note (Enter to save)…"
            className="flex-1 rounded-xl border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2 text-xs text-[var(--c-text)] placeholder:text-[var(--c-text-muted)] focus:border-[#19B8B5] focus:outline-none"
          />
          <Button size="sm" onClick={onAdd}><Plus className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
    </aside>
  );
}

function LiveAnalyticsPanel({
  confidenceScore, durationSeconds, answeredCount, totalQuestions,
}: {
  confidenceScore: number;
  durationSeconds: number;
  answeredCount: number;
  totalQuestions: number;
}) {
  return (
    <aside className="relative z-20 hidden w-[380px] shrink-0 flex-col border-l border-[var(--c-border-subtle)] bg-[var(--c-surface)]/80 backdrop-blur-xl xl:flex h-full">
      <div className="border-b border-[var(--c-border-subtle)] px-5 py-4">
        <div className="flex items-center gap-2"><Zap className="h-4 w-4 text-[#19B8B5]" /><span className="text-xs font-semibold uppercase tracking-wider text-[var(--c-text-3)]">Live Telemetry</span></div>
      </div>
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--c-text-3)]">Estimated Confidence</span>
            <span className="text-xs font-mono font-bold text-[#19B8B5]">{confidenceScore}%</span>
          </div>
          <ConfidenceMeter score={confidenceScore} />
        </div>

        <div className="rounded-2xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-4 space-y-3 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--c-text-3)]">Progress Overview</span>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-[var(--c-surface)] p-3 border border-[var(--c-border-subtle)]">
              <span className="text-xl font-bold font-mono text-[var(--c-text)]">{answeredCount}/{totalQuestions}</span>
              <p className="text-[10px] text-[var(--c-text-muted)] mt-0.5">Answered</p>
            </div>
            <div className="rounded-xl bg-[var(--c-surface)] p-3 border border-[var(--c-border-subtle)]">
              <span className="text-xl font-bold font-mono text-[#67E8F9]">{formatTime(durationSeconds)}</span>
              <p className="text-[10px] text-[var(--c-text-muted)] mt-0.5">Elapsed Time</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#19B8B5]/15 bg-[#19B8B5]/5 p-4 text-xs leading-relaxed text-[var(--c-text-2)] space-y-2">
          <div className="flex items-center gap-2 font-semibold text-[#19B8B5]">
            <Brain className="h-4 w-4 shrink-0" />
            <span>Active AI Deliberation</span>
          </div>
          <p className="text-[11px] text-[var(--c-text-3)]">The multi-persona evaluator tracks technical depth, communication conciseness, and customer empathy after each response.</p>
        </div>
      </div>
    </aside>
  );
}