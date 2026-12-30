export type ThemeMode = 'paper' | 'forest' | 'slate' | 'terracotta';

export type VoiceEngine = 'local' | 'gemini';
export type GeminiTtsModel = 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';

export interface UserSettings {
  theme: ThemeMode;
  voiceEngine: VoiceEngine;
  voiceURI: string;
  geminiModel: GeminiTtsModel;
  geminiVoice: string;
  ttsRate: number;
  ttsPitch: number;
  dailyGoal: number;
}

export interface SrsCardState {
  interval: number;
  ease: number;
  reps: number;
  dueAtUtc: string;
  lapses?: number;
  lastReviewedAtUtc?: string;
}

export interface FlashcardSessionState {
  dateUtc: string;
  reviewedIds: string[];
  shuffleSeed: number;
}

export interface QuizHistoryEntry {
  id: string;
  mode: 'article' | 'cloze' | 'mcq';
  score: number;
  total: number;
  completedAtUtc: string;
}

export interface UserStats {
  streakDays: number;
  lastActiveDate: string | null;
  totalReviewed: number;
  quizHistory: QuizHistoryEntry[];
}

export interface AppState {
  version: 1;
  settings: UserSettings;
  srs: Record<string, SrsCardState>;
  starredVocabIds: string[];
  flashcardSession: FlashcardSessionState;
  completedLessons: string[];
  bookmarks: string[];
  stats: UserStats;
}

export interface AppBackupPayload extends AppState {
  exportedAtUtc: string;
}
