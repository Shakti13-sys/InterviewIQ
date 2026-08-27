import { create } from 'zustand';
import type {
  AIModuleStatus,
  FeedbackReport,
  InterviewConfig,
  InterviewNote,
  InterviewQuestion,
  InterviewerPersona,
  QAResponse,
} from '@/types';
import { interviewService } from '@/services/interviewService';
import { uid } from '@/lib/utils';

interface InterviewState {
  sessionId: string | null;
  config: InterviewConfig | null;
  questions: InterviewQuestion[];
  panelMembers: InterviewerPersona[];
  responses: QAResponse[];
  notes: InterviewNote[];
  currentQuestionIndex: number;
  startedAt: number | null;
  durationSeconds: number;
  aiModules: AIModuleStatus[];
  confidenceScore: number;
  difficultyLevel: number;
  isAIThinking: boolean;
  report: FeedbackReport | null;
  followUpActive: boolean;
  followUpQuestion: string | null;
  challengingPersona: InterviewerPersona | null;
  isVague: boolean;
  isContradictory: boolean;
  error: string | null;

  startSession: (config: InterviewConfig) => Promise<void>;
  submitAnswer: (answer: string, durationSeconds: number, isFollowup?: boolean) => Promise<{ needsFollowup: boolean; followUpQuestion: string | null }>;
  advanceToNextQuestion: () => Promise<void>;
  triggerFollowUp: (question: string) => void;
  dismissFollowUp: () => void;
  addNote: (text: string) => void;
  deleteNote: (id: string) => void;
  setAIThinking: (v: boolean) => void;
  activateModule: (module: AIModuleStatus['module']) => void;
  updateModuleProgress: (module: AIModuleStatus['module'], progress: number) => void;
  completeAllModules: () => void;
  setDuration: (s: number) => void;
  setConfidence: (n: number) => void;
  setDifficulty: (n: number) => void;
  finishSession: () => Promise<void>;
  reset: () => void;
}

const initialState = {
  sessionId: null as string | null,
  config: null as InterviewConfig | null,
  questions: [] as InterviewQuestion[],
  panelMembers: [] as InterviewerPersona[],
  responses: [] as QAResponse[],
  notes: [] as InterviewNote[],
  currentQuestionIndex: 0,
  startedAt: null as number | null,
  durationSeconds: 0,
  aiModules: [] as AIModuleStatus[],
  confidenceScore: 50,
  difficultyLevel: 2,
  isAIThinking: false,
  report: null as FeedbackReport | null,
  followUpActive: false,
  followUpQuestion: null as string | null,
  challengingPersona: null as InterviewerPersona | null,
  isVague: false,
  isContradictory: false,
  error: null as string | null,
};

export const useInterviewStore = create<InterviewState>((set, get) => ({
  ...initialState,

  startSession: async (config) => {
    set({ error: null });
    const result = await interviewService.startSession(config);
    set({
      sessionId: result.sessionId,
      config,
      questions: result.questions,
      panelMembers: result.panelMembers || [],
      responses: [],
      notes: [],
      currentQuestionIndex: 0,
      startedAt: result.startedAt,
      durationSeconds: 0,
      aiModules: result.aiModules,
      confidenceScore: result.confidenceScore,
      difficultyLevel: result.difficultyLevel,
      isAIThinking: false,
      report: null,
      followUpActive: false,
      followUpQuestion: null,
      challengingPersona: null,
      isVague: false,
      isContradictory: false,
    });
  },

  submitAnswer: async (answer, durationSeconds, isFollowup = false) => {
    const state = get();
    if (!state.config || !state.sessionId) return { needsFollowup: false, followUpQuestion: null };
    const question = state.questions[state.currentQuestionIndex];

    const result = await interviewService.submitAnswer(state.sessionId, {
      questionId: question?.id ?? '',
      questionIndex: state.currentQuestionIndex,
      answer,
      durationSeconds,
      isFollowup,
    });

    const response: QAResponse = {
      questionId: result.response.questionId,
      questionIndex: result.response.questionIndex,
      answer: result.response.answer,
      timestamp: result.response.timestamp,
      durationSeconds: result.response.durationSeconds,
      confidenceScore: result.response.confidenceScore,
    };

    set({
      responses: isFollowup
        ? [...state.responses.filter((r) => !(r.questionIndex === state.currentQuestionIndex && isFollowup)), response]
        : [...state.responses, response],
      confidenceScore: result.confidenceScore,
      difficultyLevel: result.difficultyLevel,
      followUpQuestion: result.followUpQuestion,
      followUpActive: result.needsFollowup && !isFollowup,
      challengingPersona: result.challengingPersona || null,
      isVague: !!result.isVague,
      isContradictory: !!result.isContradictory,
    });

    return { needsFollowup: result.needsFollowup && !isFollowup, followUpQuestion: result.followUpQuestion };
  },

  advanceToNextQuestion: async () => {
    const state = get();
    if (!state.sessionId) return;
    const next = Math.min(state.currentQuestionIndex + 1, state.questions.length - 1);

    if (next !== state.currentQuestionIndex) {
      const question = await interviewService.generateNextQuestion(state.sessionId, next);
      set((s) => ({
        questions: s.questions.map((q, i) => (i === next ? question : q)),
      }));
    }

    const nextDiff = get().questions[next]?.difficulty ?? state.difficultyLevel;
    set({ currentQuestionIndex: next, difficultyLevel: nextDiff, isAIThinking: false, followUpActive: false, followUpQuestion: null });
  },

  triggerFollowUp: (question) => set({ followUpActive: true, isAIThinking: false, followUpQuestion: question }),
  dismissFollowUp: () => set({ followUpActive: false }),

  addNote: (text) => {
    const state = get();
    const note: InterviewNote = { id: uid('note'), text, timestamp: Date.now() };
    set({ notes: [...state.notes, note] });
  },

  deleteNote: (id) => {
    set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
  },

  setAIThinking: (v) => set({ isAIThinking: v }),

  activateModule: (module) => {
    set((s) => ({
      aiModules: s.aiModules.map((m) =>
        m.module === module ? { ...m, active: true, progress: m.progress } : { ...m, active: false },
      ),
    }));
  },

  updateModuleProgress: (module, progress) => {
    set((s) => ({
      aiModules: s.aiModules.map((m) => (m.module === module ? { ...m, progress } : m)),
    }));
  },

  completeAllModules: () => {
    set((s) => ({
      aiModules: s.aiModules.map((m) => ({ ...m, active: false, progress: 100 })),
    }));
  },

  setDuration: (s) => set({ durationSeconds: s }),
  setConfidence: (n) => set({ confidenceScore: n }),
  setDifficulty: (n) => set({ difficultyLevel: n }),

  finishSession: async () => {
    const state = get();
    if (!state.config || !state.sessionId || state.report) return;
    const report = await interviewService.finishSession(state.sessionId, state.durationSeconds);
    set({ report });
  },

  reset: () => set({ ...initialState }),
}));
