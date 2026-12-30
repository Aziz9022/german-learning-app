export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type Gender = 'masculine' | 'feminine' | 'neuter' | 'plural' | 'unknown';

export type Article = 'der' | 'die' | 'das' | null;

export type VocabType = 'noun' | 'verb' | 'adjective' | 'compound' | 'phrase';

export interface VocabItem {
  id: string;
  german: string;
  article: Article;
  gender: Gender;
  type: VocabType;
  cefr: CefrLevel;
  english: string;
  exampleDe: string;
  exampleEn: string;
  targetWord?: string;
  category: string;
  tags: string[];
  source: string;
}

export type CollectionId = 'notes1' | 'notes3' | 'note4' | 'note5' | 'note6' | 'advanced';

export interface LessonSummary {
  id: string;
  collection: CollectionId;
  section: string;
  title: string;
  order: number;
  cefr: CefrLevel;
  summary: string;
  tags: string[];
  contentPath: string;
  imageCount: number;
  sourcePath: string;
}

export interface LessonDetail extends LessonSummary {
  markdown: string;
}

export type QuizKind = 'article' | 'cloze' | 'mcq';

export interface QuizItem {
  id: string;
  type: QuizKind;
  cefr: CefrLevel;
  prompt: string;
  hint?: string;
  options?: string[];
  answer: string;
  explanation: string;
  sourceRef: string;
  category?: string;
}

export interface BotStep {
  id: string;
  botTextDe: string;
  botTextEn: string;
  hints: string[];
  expectedPatterns: string[];
  quickReplies: string[];
  nextStepId: string | null;
}

export interface BotScenario {
  id: string;
  title: string;
  level: CefrLevel;
  description: string;
  sourceRef: string;
  steps: BotStep[];
}

export interface QaIssue {
  source: string;
  reason: string;
  rawLine: string;
}

export type CefrCounts = Record<CefrLevel, number>;

export interface DataQaReport {
  generatedAt: string;
  totals: {
    sourceMarkdownFiles: number;
    sourceAssets: number;
    vocabEntries: number;
    note6TopicVocabAdded: number;
    advancedVocabAdded: number;
    lessonsIndexed: number;
    advancedLessonsAdded: number;
    quizzesGenerated: number;
    advancedQuizzesAdded: number;
    botScenariosGenerated: number;
    strippedHtmlLinks: number;
    filteredDecorativeIconRefs: number;
    uniqueDecorativeIconsFiltered: number;
    substantiveAssetsCopied: number;
    malformedEntriesLogged: number;
  };
  cefrBreakdown: {
    vocab: CefrCounts;
    lessons: CefrCounts;
    quizzes: CefrCounts;
  };
  collections: Record<
    string,
    {
      markdownFiles: number;
      lessonsIndexed?: number;
      vocabParsed?: number;
      strippedHtmlLinks: number;
      filteredIconRefs: number;
      keptImageRefs: number;
    }
  >;
  malformedEntries: QaIssue[];
  warnings: string[];
}
