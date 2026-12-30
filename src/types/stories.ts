import type { Article, CefrLevel } from './content';

export const STORY_GENRES = [
  'Everyday & Slice of Life',
  'Travel & City',
  'Mystery & Thriller',
  'Tech & Career',
  'Sports & Fitness',
  'Humor',
  'Sci-Fi',
  'Science & Research Essays',
] as const;

export type StoryGenre = (typeof STORY_GENRES)[number];

export type StorySource = 'builtin' | 'upload' | 'ai';

export type WordGlossMode = 'off' | 'tap' | 'interlinear';

export interface StorySummary {
  id: string;
  title: string;
  cefr: CefrLevel;
  genre: StoryGenre;
  wordCount: number;
  readingMinutes: number;
  dialogueRatio: number;
  summaryEn: string;
  source?: StorySource;
  sourceLanguage?: 'de' | 'en';
  createdAtUtc?: string;
}

export interface StoryParagraph {
  id: string;
  sentences: string[];
  en?: string;
  translatedDe?: boolean;
  wordGlosses?: Record<string, string>;
}

export interface StoryKeyVocabItem {
  german: string;
  article?: Article;
  english: string;
  vocabId?: string;
}

export interface StoryIdiomItem {
  phraseDe: string;
  meaningEn: string;
  note?: string;
}

export interface StoryQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface StoryChapterMarker {
  id: string;
  title: string;
  paragraphStartIndex: number;
}

export interface StoryDetail extends StorySummary {
  paragraphs: StoryParagraph[];
  wordGlosses?: Record<string, string>;
  keyVocab: StoryKeyVocabItem[];
  idioms: StoryIdiomItem[];
  quiz: StoryQuizQuestion[];
  chapters?: StoryChapterMarker[];
}

export interface StoryReadingProgress {
  storyId: string;
  completedParagraphIds: string[];
  lastParagraphIndex: number;
  completed: boolean;
  quizScore?: {
    score: number;
    total: number;
    completedAtUtc: string;
  };
  updatedAtUtc: string;
}
