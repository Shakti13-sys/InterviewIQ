import type {
  AIModule,
  AIModuleStatus,
  FeedbackReport,
  InterviewConfig,
  InterviewQuestion,
} from '@/types';
import { api } from '@/lib/apiClient';

/**
 * Thin client for the InterviewIQ backend (FastAPI + Interviewer/Evaluator/
 * Coach agents). No mock data, no local scoring — every question, score,
 * and report comes from the real multi-agent pipeline on the server.
 */

export const AI_MODULE_DEFS: { module: AIModule; label: string }[] = [
  { module: 'resume-analysis', label: 'Resume Analysis' },
  { module: 'skill-mapping', label: 'Skill Mapping' },
  { module: 'question-planning', label: 'Question Planning' },
  { module: 'reasoning', label: 'Reasoning' },
  { module: 'adaptive-difficulty', label: 'Adaptive Difficulty' },
  { module: 'behavior-analysis', label: 'Behavior Analysis' },
  { module: 'confidence-estimation', label: 'Confidence Estimation' },
];

function makeModules(): AIModuleStatus[] {
  return AI_MODULE_DEFS.map((d) => ({ module: d.module, label: d.label, active: false, progress: 0 }));
}

export interface SessionStartResult {
  sessionId: string;
  config: InterviewConfig;
  questions: InterviewQuestion[];
  panelMembers?: import('@/types').InterviewerPersona[];
  aiModules: AIModuleStatus[];
  confidenceScore: number;
  difficultyLevel: number;
  startedAt: number;
}

export interface SubmitAnswerResult {
  response: { questionId: string; questionIndex: number; answer: string; timestamp: number; durationSeconds: number; confidenceScore: number };
  confidenceScore: number;
  difficultyLevel: number;
  needsFollowup: boolean;
  followUpQuestion: string | null;
  evaluationSummary: string;
  isVague?: boolean;
  isContradictory?: boolean;
  interviewerPersona?: import('@/types').InterviewerPersona;
  challengingPersona?: import('@/types').InterviewerPersona;
}

export const interviewService = {
  totalQuestions: 5,

  initialModules(): AIModuleStatus[] {
    return makeModules();
  },

  async startSession(config: InterviewConfig): Promise<SessionStartResult> {
    return api.post<SessionStartResult>('/api/v1/sessions', config);
  },

  async generateNextQuestion(sessionId: string, index: number): Promise<InterviewQuestion> {
    const res = await api.post<{ question: InterviewQuestion; difficultyLevel: number }>(
      `/api/v1/sessions/${sessionId}/questions/${index}/generate`,
    );
    return res.question;
  },

  async submitAnswer(
    sessionId: string,
    body: { questionId: string; questionIndex: number; answer: string; durationSeconds: number; isFollowup: boolean },
  ): Promise<SubmitAnswerResult> {
    return api.post<SubmitAnswerResult>(`/api/v1/sessions/${sessionId}/answers`, body);
  },

  async finishSession(sessionId: string, durationSeconds: number): Promise<FeedbackReport> {
    return api.post<FeedbackReport>(`/api/v1/sessions/${sessionId}/finish`, { durationSeconds });
  },
};
