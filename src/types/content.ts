export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type Gender = 'masculine' | 'feminine' | 'neuter' | 'plural' | 'unknown';

export type Article = 'der' | 'die' | 'das' | null;

export type VocabType = 'noun' | 'verb' | 'adjective' | 'compound' | 'phrase';

export type DomainTrack =
  | 'Daily Life & Travel'
  | 'Tech & Engineering'
  | 'Finance & Business'
  | 'Sports & Fitness'
  | 'Academic & Debate';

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

export interface KeyPhraseItem {
  phraseDe: string;
  meaningEn: string;
  article?: Article;
}

export interface BotStep {
  id: string;
  botTextDe: string;
  botTextEn: string;
  hints: string[];
  expectedPatterns: string[];
  quickReplies: string[];
  keyPhrases: KeyPhraseItem[];
  nextStepId: string | null;
}

export interface BotScenario {
  id: string;
  title: string;
  level: CefrLevel;
  domain: DomainTrack;
  description: string;
  sourceRef: string;
  steps: BotStep[];
}

export interface GrammarFormulaRow {
  label: string;
  pattern: string;
  example: string;
  note?: string;
}

export interface GrammarExample {
  de: string;
  en: string;
  highlight?: string;
}

export interface GrammarQuickCheck {
  id: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface TopicSet {
  id: string;
  topic: string;
  titleDe: string;
  titleEn: string;
  article: Article;
  cefr: CefrLevel;
  subtopics: string[];
  vocabIds: string[];
}

export interface GrammarUnit {
  id: string;
  cefr: CefrLevel;
  order: number;
  title: string;
  summary: string;
  ruleExplanation: string;
  formulaRows: GrammarFormulaRow[];
  examples: GrammarExample[];
  keyVocabulary: Array<{ word: string; gloss: string; article?: Article }>;
  quickChecks: GrammarQuickCheck[];
  extraNotes?: string[];
  referenceLessonIds?: string[];
}

export interface CourseModule {
  id: string;
  cefr: CefrLevel;
  order: number;
  title: string;
  goal: string;
  grammarUnitId: string;
  vocabCategoryHint: string;
  scenarioId: string;
  quizModeHint: QuizKind;
}

export interface CourseTrack {
  cefr: CefrLevel;
  title: string;
  description: string;
  modules: CourseModule[];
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
    phrasesTotal: number;
    note6TopicVocabAdded: number;
    advancedVocabAdded: number;
    phrasesPackAdded: number;
    topicsGenerated: number;
    lessonsIndexed: number;
    advancedLessonsAdded: number;
    grammarUnitsGenerated: number;
    courseModulesGenerated: number;
    quizzesGenerated: number;
    advancedQuizzesAdded: number;
    botScenariosGenerated: number;
    storiesGenerated?: number;
    strippedHtmlLinks: number;
    filteredDecorativeIconRefs: number;
    uniqueDecorativeIconsFiltered: number;
    substantiveAssetsCopied: number;
    malformedEntriesLogged: number;
  };
  cefrBreakdown: {
    vocab: CefrCounts;
    phrases: CefrCounts;
    lessons: CefrCounts;
    grammarUnits: CefrCounts;
    quizzes: CefrCounts;
    botScenarios: CefrCounts;
    stories?: CefrCounts;
  };
  domainBreakdown: Record<DomainTrack, number>;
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
