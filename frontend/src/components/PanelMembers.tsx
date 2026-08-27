import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, Mic, Sparkles } from 'lucide-react';
import type { InterviewerPersona } from '../types';

interface PanelMembersProps {
  panelMembers: InterviewerPersona[];
  activePersonaId?: string;
  isSpeaking?: boolean;
  isListening?: boolean;
  onSelectPersona?: (p: InterviewerPersona) => void;
}

export const DEFAULT_PANEL: InterviewerPersona[] = [
  {
    id: 'alex_tech',
    name: 'Alex Chen',
    role: 'Tech Lead',
    title: 'Principal Systems Architect',
    avatar: 'AC',
    color: '#19B8B5',
    bio: 'Deep system architecture, concurrency, and technical depth.',
  },
  {
    id: 'sarah_pm',
    name: 'Sarah Jenkins',
    role: 'Product Manager',
    title: 'VP of Product Strategy',
    avatar: 'SJ',
    color: '#F59E0B',
    bio: 'Customer impact, business ROI, and product usability.',
  },
  {
    id: 'david_hm',
    name: 'David Vance',
    role: 'Hiring Manager',
    title: 'Director of Engineering',
    avatar: 'DV',
    color: '#3B82F6',
    bio: 'Leadership, collaboration, ownership, and communication.',
  },
  {
    id: 'elena_cx',
    name: 'Elena Rostova',
    role: 'Reliability & Ops',
    title: 'Lead Reliability Architect',
    avatar: 'ER',
    color: '#EC4899',
    bio: 'Edge cases, failure recovery, and operational resilience.',
  },
];

export const PanelMembers: React.FC<PanelMembersProps> = ({
  panelMembers = DEFAULT_PANEL,
  activePersonaId = 'alex_tech',
  isSpeaking = false,
  isListening = false,
}) => {
  const members = panelMembers.length > 0 ? panelMembers : DEFAULT_PANEL;

  return (
    <div className="rounded-2xl border border-[var(--c-border-subtle)] bg-[var(--c-card)]/80 backdrop-blur-md p-3.5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--c-primary-muted)] text-[var(--c-primary)]">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-[var(--c-text)]">AI Interviewer Panel</span>
            <span className="ml-2 text-[10px] font-mono text-[var(--c-text-muted)]">Multi-Persona Evaluation</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-300 font-semibold ml-2">
            ⚠️ AI Interaction Disclosure
          </span>
        </div>

        {/* Live Audio Status */}
        <div className="flex items-center gap-2">
          <AnimatePresence>
            {isSpeaking && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-1.5 rounded-full bg-[#19B8B5]/15 border border-[#19B8B5]/30 px-2.5 py-0.5 text-[10px] font-mono text-[#19B8B5]"
              >
                <Volume2 className="h-3 w-3 animate-pulse" />
                <span>AI Speaking</span>
                <span className="flex gap-0.5 items-end h-2.5">
                  <span className="w-0.5 bg-[#19B8B5] animate-bounce h-2" />
                  <span className="w-0.5 bg-[#19B8B5] animate-bounce h-3 delay-75" />
                  <span className="w-0.5 bg-[#19B8B5] animate-bounce h-1.5 delay-150" />
                </span>
              </motion.div>
            )}

            {isListening && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-mono text-emerald-400"
              >
                <Mic className="h-3 w-3 animate-pulse" />
                <span>Listening to Candidate</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Grid of Panel Members */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {members.map((persona) => {
          const isActive = persona.id === activePersonaId;
          const color = persona.color || '#19B8B5';

          return (
            <motion.div
              key={persona.id}
              whileHover={{ y: -1 }}
              className={`relative flex items-center gap-2.5 rounded-xl border p-2.5 transition-all ${
                isActive
                  ? 'border-[var(--c-primary)] bg-[var(--c-surface)] shadow-md ring-1 ring-[var(--c-primary)]/30'
                  : 'border-[var(--c-border-subtle)] bg-[var(--c-surface)]/50 opacity-75 hover:opacity-100'
              }`}
            >
              {/* Avatar with active speaker halo */}
              <div className="relative shrink-0">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: color }}
                >
                  {persona.avatar || persona.name.slice(0, 2).toUpperCase()}
                </div>

                {isActive && (
                  <span
                    className="absolute -top-1 -right-1 flex h-3 w-3"
                    title="Active Speaker"
                  >
                    <span
                      className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                      style={{ backgroundColor: color }}
                    />
                    <span
                      className="relative inline-flex h-3 w-3 rounded-full border-2 border-[var(--c-card)]"
                      style={{ backgroundColor: color }}
                    />
                  </span>
                )}
              </div>

              {/* Persona info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-semibold text-[var(--c-text)] truncate">{persona.name}</span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className="text-[9px] font-mono font-medium px-1.5 py-0.2 rounded"
                    style={{ backgroundColor: `${color}18`, color }}
                  >
                    {persona.role}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
