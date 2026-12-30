export type ThemeMode = 'paper' | 'forest' | 'slate' | 'terracotta';

export interface UserSettings {
  theme: ThemeMode;
  voiceURI: string;
  ttsRate: number;
  ttsPitch: number;
  dailyGoal: number;
}

export interface SrsCardState {
  interval: number;
  ease: number;
  reps: number;
  dueAtUtc: string;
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
  completedLessons: string[];
  bookmarks: string[];
  stats: UserStats;
}

export interface AppBackupPayload extends AppState {
  exportedAtUtc: string;
}
