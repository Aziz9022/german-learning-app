import type { CefrLevel } from '../../src/types/content.ts';
import {
  STORY_GENRES,
  type StoryDetail,
  type StoryGenre,
  type StorySummary,
} from '../../src/types/stories.ts';

export const STORY_TIER_TARGETS: Record<
  CefrLevel,
  {
    targetCount: number;
    targetDialogueRatio: number;
    minWords: number;
    maxWords: number;
    paragraphCountHint: string;
    grammarFocus: string;
  }
> = {
  A1: {
    targetCount: 30,
    targetDialogueRatio: 0.7,
    minWords: 280,
    maxWords: 500,
    paragraphCountHint: '3 to 4 short paragraphs',
    grammarFocus: 'present tense, polite everyday phrases, basic questions, separable verbs',
  },
  A2: {
    targetCount: 25,
    targetDialogueRatio: 0.6,
    minWords: 480,
    maxWords: 650,
    paragraphCountHint: '3 to 4 paragraphs',
    grammarFocus: 'Perfekt and basic Präteritum, weil/dass/deshalb connectors, everyday expressions',
  },
  B1: {
    targetCount: 20,
    targetDialogueRatio: 0.5,
    minWords: 850,
    maxWords: 1200,
    paragraphCountHint: '5 to 7 paragraphs',
    grammarFocus: 'narrative Präteritum/Plusquamperfekt, relative clauses, common spoken idioms',
  },
  B2: {
    targetCount: 15,
    targetDialogueRatio: 0.45,
    minWords: 1100,
    maxWords: 1350,
    paragraphCountHint: '6 to 8 paragraphs',
    grammarFocus: 'passive voice, Nomen-Verb-Verbindungen, workplace and social nuance',
  },
  C1: {
    targetCount: 10,
    targetDialogueRatio: 0.25,
    minWords: 1400,
    maxWords: 1650,
    paragraphCountHint: '7 to 9 paragraphs',
    grammarFocus: 'formal register, Konjunktiv I indirect speech, extended Partizipialattribute',
  },
  C2: {
    targetCount: 5,
    targetDialogueRatio: 0.15,
    minWords: 1450,
    maxWords: 1850,
    paragraphCountHint: '7 to 10 dense paragraphs',
    grammarFocus: 'academic/research prose, Nominalstil, modal particles, epistemic modals',
  },
};

export function countStoryWords(paragraphs: StoryDetail['paragraphs']): number {
  let words = 0;
  for (const p of paragraphs) {
    for (const s of p.sentences) {
      const tokens = s.trim().split(/\s+/).filter(Boolean);
      words += tokens.length;
    }
  }
  return words;
}

export function estimateDialogueRatio(paragraphs: StoryDetail['paragraphs']): number {
  let totalSentences = 0;
  let dialogueSentences = 0;
  for (const p of paragraphs) {
    for (const s of p.sentences) {
      const trimmed = s.trim();
      if (!trimmed) continue;
      totalSentences += 1;
      if (
        trimmed.includes('„') ||
        trimmed.includes('"') ||
        trimmed.includes('»') ||
        trimmed.startsWith('—') ||
        trimmed.startsWith('-') ||
        /^[A-Za-zÄÖÜäöüß]{2,20}:/.test(trimmed)
      ) {
        dialogueSentences += 1;
      }
    }
  }
  if (totalSentences === 0) return 0;
  return Number((dialogueSentences / totalSentences).toFixed(2));
}

export function toStorySummary(story: StoryDetail): StorySummary {
  return {
    id: story.id,
    title: story.title,
    cefr: story.cefr,
    genre: story.genre,
    wordCount: story.wordCount,
    readingMinutes: story.readingMinutes,
    dialogueRatio: story.dialogueRatio,
    summaryEn: story.summaryEn,
    source: story.source ?? 'builtin',
  };
}

export function isValidGenre(genre: unknown): genre is StoryGenre {
  return typeof genre === 'string' && (STORY_GENRES as readonly string[]).includes(genre);
}

export function validateStoryDetail(raw: unknown): { ok: true; story: StoryDetail } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Story payload must be an object' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) {
    return { ok: false, error: 'Missing story id' };
  }
  if (typeof obj.title !== 'string' || !obj.title.trim()) {
    return { ok: false, error: `Story "${obj.id}" is missing title` };
  }
  if (
    obj.cefr !== 'A1' &&
    obj.cefr !== 'A2' &&
    obj.cefr !== 'B1' &&
    obj.cefr !== 'B2' &&
    obj.cefr !== 'C1' &&
    obj.cefr !== 'C2'
  ) {
    return { ok: false, error: `Story "${obj.id}" has invalid cefr` };
  }
  if (!isValidGenre(obj.genre)) {
    return { ok: false, error: `Story "${obj.id}" has invalid genre` };
  }
  if (!Array.isArray(obj.paragraphs) || obj.paragraphs.length === 0) {
    return { ok: false, error: `Story "${obj.id}" has no paragraphs` };
  }
  for (const p of obj.paragraphs) {
    if (
      !p ||
      typeof p !== 'object' ||
      typeof (p as { id?: unknown }).id !== 'string' ||
      !Array.isArray((p as { sentences?: unknown }).sentences) ||
      (p as { sentences: unknown[] }).sentences.length === 0
    ) {
      return { ok: false, error: `Story "${obj.id}" has malformed paragraph` };
    }
  }
  if (!Array.isArray(obj.quiz) || obj.quiz.length < 3) {
    return { ok: false, error: `Story "${obj.id}" must include at least 3 quiz questions` };
  }
  for (const q of obj.quiz) {
    const qObj = q as Record<string, unknown>;
    if (
      typeof qObj.id !== 'string' ||
      typeof qObj.prompt !== 'string' ||
      !Array.isArray(qObj.options) ||
      qObj.options.length < 2 ||
      typeof qObj.answer !== 'string' ||
      typeof qObj.explanation !== 'string'
    ) {
      return { ok: false, error: `Story "${obj.id}" has malformed quiz question` };
    }
  }

  const typed = raw as StoryDetail;
  const computedWords = countStoryWords(typed.paragraphs);
  const computedMinutes = Math.max(1, Math.round(computedWords / 140));
  const computedDialogue =
    typeof typed.dialogueRatio === 'number'
      ? typed.dialogueRatio
      : estimateDialogueRatio(typed.paragraphs);

  return {
    ok: true,
    story: {
      ...typed,
      wordCount: computedWords,
      readingMinutes: computedMinutes,
      dialogueRatio: computedDialogue,
      source: typed.source ?? 'builtin',
      keyVocab: Array.isArray(typed.keyVocab) ? typed.keyVocab : [],
      idioms: Array.isArray(typed.idioms) ? typed.idioms : [],
    },
  };
}
