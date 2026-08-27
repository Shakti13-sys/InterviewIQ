export type InterviewType = 'technical' | 'behavioral' | 'system-design' | 'mixed';

export type AIModule =
  | 'resume-analysis'
  | 'skill-mapping'
  | 'question-planning'
  | 'reasoning'
  | 'adaptive-difficulty'
  | 'behavior-analysis'
  | 'confidence-estimation'
  | 'evaluation';

export interface AIModuleStatus {
  module: AIModule;
  label: string;
  active: boolean;
  progress: number;
}

export interface InterviewerPersona {
  id: string;
  name: string;
  role: string;
  title: string;
  avatar: string;
  color: string;
  bio: string;
  voicePitch?: number;
  voiceRate?: number;
}

export interface InterviewQuestion {
  id: string;
  index: number;
  text: string;
  tag: string;
  type: InterviewType;
  difficulty: 1 | 2 | 3 | 4 | 5;
  followUp?: string;
  interviewerPersona?: InterviewerPersona;
}

export interface QAResponse {
  questionId: string;
  questionIndex: number;
  answer: string;
  timestamp: number;
  durationSeconds: number;
  confidenceScore: number;
}

export interface InterviewNote {
  id: string;
  text: string;
  timestamp: number;
}

export interface InterviewConfig {
  targetRole: string;
  resumeBackground: string;
  interviewType: InterviewType;
  experienceLevel: ExperienceLevel;
}

export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'staff';

export interface InterviewSession {
  config: InterviewConfig;
  questions: InterviewQuestion[];
  panelMembers?: InterviewerPersona[];
  responses: QAResponse[];
  notes: InterviewNote[];
  currentQuestionIndex: number;
  startedAt: number;
  durationSeconds: number;
  aiModules: AIModuleStatus[];
  confidenceScore: number;
  difficultyLevel: number;
}

export interface InterviewerDebrief {
  personaId: string;
  name: string;
  role: string;
  title: string;
  avatar: string;
  color: string;
  verdict: 'strong-hire' | 'hire' | 'lean-hire' | 'no-hire';
  verdictLabel: string;
  score: number;
  summary: string;
  strengths: string[];
  concerns: string[];
  keyQuote: string;
}

export interface FeedbackReport {
  hiringReadiness: number;
  performanceIndex: number;
  confidenceIndex: number;
  communicationIndex: number;
  executiveSummary: string;
  hiringRecommendation: {
    verdict: 'strong-hire' | 'hire' | 'lean-hire' | 'no-hire';
    label: string;
    rationale: string;
  };
  skillRadar: { dimension: string; score: number; fullMark: number }[];
  confidenceTrend: { question: string; score: number }[];
  communicationTrend: { question: string; score: number }[];
  technicalAnalysis: SkillAnalysis;
  behaviorAnalysis: SkillAnalysis;
  questionReview: QuestionReview[];
  coachInsights: CoachInsight[];
  roadmap: RoadmapItem[];
  improvementPriorities: ImprovementPriority[];
  panelDebriefs?: InterviewerDebrief[];
  createdAt: number;
  durationSeconds: number;
  questionCount: number;
}

export interface SkillAnalysis {
  label: string;
  score: number;
  rating: string;
  highlights: string[];
  gaps: string[];
}

export interface QuestionReview {
  index: number;
  question: string;
  tag: string;
  difficulty: number;
  score: number;
  responseTime: string;
  confidenceScore: number;
  feedback: string;
  responseSnippet: string;
}

export interface CoachInsight {
  id: string;
  type: 'strength' | 'improvement' | 'observation';
  title: string;
  detail: string;
}

export interface RoadmapItem {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  estimatedTime: string;
  resources: { label: string; type: string }[];
}

export interface ImprovementPriority {
  id: string;
  area: string;
  impact: number;
  effort: number;
  description: string;
}
