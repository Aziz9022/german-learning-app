import type {
  BotScenario,
  CourseTrack,
  GrammarUnit,
  LessonDetail,
  LessonSummary,
  QuizItem,
  VocabItem,
} from '../types/content';
import { assetUrl } from './assets';

let cachedVocab: VocabItem[] | null = null;
let cachedLessons: LessonSummary[] | null = null;
let cachedGrammarUnits: GrammarUnit[] | null = null;
let cachedCourses: CourseTrack[] | null = null;
let cachedQuizzes: QuizItem[] | null = null;
let cachedBotScenarios: BotScenario[] | null = null;
const cachedLessonDetails = new Map<string, LessonDetail>();

export function clearDataCache(): void {
  cachedVocab = null;
  cachedLessons = null;
  cachedGrammarUnits = null;
  cachedCourses = null;
  cachedQuizzes = null;
  cachedBotScenarios = null;
  cachedLessonDetails.clear();
}

export async function loadVocab(): Promise<VocabItem[]> {
  if (cachedVocab) return cachedVocab;
  const response = await fetch(assetUrl('data/vocab.json'));
  if (!response.ok) {
    throw new Error(`Failed to load vocabulary (${response.status})`);
  }
  const data = (await response.json()) as VocabItem[];
  cachedVocab = data;
  return data;
}

export async function loadLessonsIndex(): Promise<LessonSummary[]> {
  if (cachedLessons) return cachedLessons;
  const response = await fetch(assetUrl('data/lessons.json'));
  if (!response.ok) {
    throw new Error(`Failed to load lessons index (${response.status})`);
  }
  const data = (await response.json()) as LessonSummary[];
  cachedLessons = data;
  return data;
}

export async function loadLessonDetail(contentPath: string): Promise<LessonDetail> {
  const existing = cachedLessonDetails.get(contentPath);
  if (existing) return existing;
  const response = await fetch(assetUrl(contentPath));
  if (!response.ok) {
    throw new Error(`Failed to load lesson (${response.status})`);
  }
  const detail = (await response.json()) as LessonDetail;
  cachedLessonDetails.set(contentPath, detail);
  return detail;
}

export async function loadQuizzes(): Promise<QuizItem[]> {
  if (cachedQuizzes) return cachedQuizzes;
  const response = await fetch(assetUrl('data/quizzes.json'));
  if (!response.ok) {
    throw new Error(`Failed to load quizzes (${response.status})`);
  }
  const data = (await response.json()) as QuizItem[];
  cachedQuizzes = data;
  return data;
}

export async function loadBotScenarios(): Promise<BotScenario[]> {
  if (cachedBotScenarios) return cachedBotScenarios;
  const response = await fetch(assetUrl('data/botScenarios.json'));
  if (!response.ok) {
    throw new Error(`Failed to load tutor scenarios (${response.status})`);
  }
  const data = (await response.json()) as BotScenario[];
  cachedBotScenarios = data;
  return data;
}

export async function loadGrammarUnits(): Promise<GrammarUnit[]> {
  if (cachedGrammarUnits) return cachedGrammarUnits;
  const response = await fetch(assetUrl('data/grammarUnits.json'));
  if (!response.ok) {
    throw new Error(`Failed to load grammar units (${response.status})`);
  }
  const data = (await response.json()) as GrammarUnit[];
  cachedGrammarUnits = data;
  return data;
}

export async function loadCourses(): Promise<CourseTrack[]> {
  if (cachedCourses) return cachedCourses;
  const response = await fetch(assetUrl('data/courses.json'));
  if (!response.ok) {
    throw new Error(`Failed to load courses (${response.status})`);
  }
  const data = (await response.json()) as CourseTrack[];
  cachedCourses = data;
  return data;
}
