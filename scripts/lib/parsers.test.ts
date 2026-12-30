import { describe, expect, it } from 'vitest';
import { ALL_BOT_SCENARIOS } from '../data/botScenarios/index.ts';
import { ADVANCED_LESSONS_SEED } from '../data/c1C2LessonsSeed.ts';
import { ADVANCED_QUIZZES_SEED } from '../data/c1C2QuizzesSeed.ts';
import { ADVANCED_VOCAB_SEED } from '../data/c1C2VocabSeed.ts';
import { COURSE_TRACKS_SEED } from '../data/coursesSeed.ts';
import { GRAMMAR_UNIT_EXTRA_NOTES } from '../data/grammarUnitNotesSeed.ts';
import { GRAMMAR_UNITS_SEED } from '../data/grammarUnitsSeed.ts';
import { PHRASES_A1_TO_C2_SEED } from '../data/phrasesA1ToC2Seed.ts';
import { estimateLessonCefr, estimateVocabCefr } from './cefrTagger.ts';
import {
  cleanLessonMarkdown,
  extractNotes3ClozeDrills,
  normalizeGenderTag,
  parseNote6FilenameMetadata,
  parseNote6Sheet,
  parseNotes2File,
  parseNotes3AnswerKey,
  stripDeadHtmlLinks,
} from './parsers.ts';

describe('normalizeGenderTag', () => {
  it('normalizes male/female/neutral variants consistently', () => {
    expect(normalizeGenderTag('male')).toMatchObject({ article: 'der', gender: 'masculine' });
    expect(normalizeGenderTag('m')).toMatchObject({ article: 'der', gender: 'masculine' });
    expect(normalizeGenderTag('masc.')).toMatchObject({ article: 'der', gender: 'masculine' });
    expect(normalizeGenderTag('female')).toMatchObject({ article: 'die', gender: 'feminine' });
    expect(normalizeGenderTag('fem.')).toMatchObject({ article: 'die', gender: 'feminine' });
    expect(normalizeGenderTag('neutral')).toMatchObject({ article: 'das', gender: 'neuter' });
    expect(normalizeGenderTag('neut.')).toMatchObject({ article: 'das', gender: 'neuter' });
  });

  it('normalizes plural and composite plural tags to die', () => {
    expect(normalizeGenderTag('plural, feminine')).toMatchObject({
      article: 'die',
      gender: 'feminine',
      isPlural: true,
    });
    expect(normalizeGenderTag('f, pl')).toMatchObject({
      article: 'die',
      gender: 'feminine',
      isPlural: true,
    });
    expect(normalizeGenderTag('plural, no gender')).toMatchObject({
      article: 'die',
      gender: 'plural',
      isPlural: true,
    });
  });

  it('ignores non-gender parenthetical hints such as (auf)', () => {
    expect(normalizeGenderTag('auf')).toMatchObject({
      article: null,
      gender: 'unknown',
      recognized: false,
    });
  });
});

describe('parseNotes2File', () => {
  it('parses mixed gender labels, en-dashes, bold headwords, and skips Airy-fairy', () => {
    const sample = `---
id: test
title: "TEST"
---

# TEST

\u00a0

Airy-fairy - unrealistic or unlikely to be true or effective

Diese Idee ist zu **airy-fairy**.

This idea is too **unrealistic**.

\u00a0

**boshaft** **- Malicious****\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0**

Der Kommentar war **boshaft**.

The comment was **malicious**.

\u00a0

Befreien – to Free

Die Feuerwehr konnte die Katze **befreien**.

The fire department could **free** the cat.

\u00a0

Fahrrad (neutral) - Bicycle

Das **Fahrrad** gehört meinem Bruder.

The **bicycle** belongs to my brother.

\u00a0

Haustür (feminine) - house door

Ich öffnete die **Haustür**.

I opened the **house door**.
`;

    const { items, issues } = parseNotes2File(sample, 'Mixed', 'compound', 'notes2/TEST.md');

    expect(items).toHaveLength(4);
    expect(items.find((i) => i.german.toLowerCase() === 'airy-fairy')).toBeUndefined();

    expect(items[0]).toMatchObject({
      german: 'boshaft',
      english: 'Malicious',
      targetWord: 'boshaft',
      exampleDe: 'Der Kommentar war boshaft.',
    });
    expect(items[1]).toMatchObject({
      german: 'Befreien',
      english: 'to Free',
      targetWord: 'befreien',
    });
    expect(items[2]).toMatchObject({
      german: 'Fahrrad',
      article: 'das',
      gender: 'neuter',
    });
    expect(items[3]).toMatchObject({
      german: 'Haustür',
      article: 'die',
      gender: 'feminine',
    });

    expect(issues.some((iss) => iss.reason.includes('Airy-fairy'))).toBe(true);
    expect(issues.some((iss) => iss.reason.includes('bolding'))).toBe(true);
    expect(issues.some((iss) => iss.reason.includes('non-ASCII dash'))).toBe(true);
  });
});

describe('stripDeadHtmlLinks & cleanLessonMarkdown', () => {
  it('strips local .html and #filepos links while preserving external URLs', () => {
    const input =
      'See [Chapter 2](index_split_003.html#filepos36478), [Unit 4](ch04.html), and [DWDS](https://www.dwds.de).';
    const { cleaned, strippedCount } = stripDeadHtmlLinks(input);

    expect(strippedCount).toBe(2);
    expect(cleaned).toBe('See Chapter 2, Unit 4, and [DWDS](https://www.dwds.de).');
  });

  it('filters decorative icons, turns blank-line icon into _____, and rewrites substantive webp paths', () => {
    const input = `
Check item ![check](../../assets/ae370673-check.png.webp)

Sie ![image](../../assets/8d0f0217-image.webp) (sein) nett.

![Lip diagram](../assets/7bf00004-image.webp)
`;
    const result = cleanLessonMarkdown(input, {
      collection: 'notes3',
      decorativeAssets: new Set(['ae370673-check.png.webp', '8d0f0217-image.webp']),
      knownAssets: new Set(['ae370673-check.png.webp', '8d0f0217-image.webp', '7bf00004-image.webp']),
    });

    expect(result.filteredIcons).toBe(2);
    expect(result.keptImages).toEqual(['7bf00004-image.webp']);
    expect(result.cleaned).not.toContain('ae370673-check.png.webp');
    expect(result.cleaned).toContain('Sie  _____  (sein) nett.');
    expect(result.cleaned).toContain('![Lip diagram](assets/7bf00004-image.webp)');
  });
});

describe('parseNote6FilenameMetadata & notes3 cloze extraction', () => {
  it('parses unambiguous note6 filenames and ignores ambiguous ones', () => {
    expect(parseNote6FilenameMetadata('das Haus - house 58.md')).toEqual({
      article: 'das',
      gender: 'neuter',
      german: 'Haus',
      english: 'house',
    });
    expect(parseNote6FilenameMetadata('das Badezimmer 72 bathroom.md')).toEqual({
      article: 'das',
      gender: 'neuter',
      german: 'Badezimmer',
      english: 'bathroom',
    });
    expect(parseNote6FilenameMetadata('auswärts essen eating out.md')).toBeNull();
  });

  it('extracts verified cloze drills from notes3 unit + Answer Key (sentence or single-word)', () => {
    const ak = `---
title: "Answer Key"
---
[1](ch01.html#ch29qa745). Das Mädchen heißt Marie Wendt.
[2](ch10.html#ch29qa746). ist
`;
    const unit = `---
title: "Unit 10"
---
[1](ch29_answer.html#ch29qa745a). Das Mädchen  (heißen) Marie Wendt.
[2](ch29_answer.html#ch29qa746a). Sie  (sein) siebzehn Jahre alt.
`;
    const akMap = parseNotes3AnswerKey(ak);
    const drills = extractNotes3ClozeDrills(unit, akMap, 'notes3/Unit10.md', 'Unit 10');

    expect(drills).toHaveLength(2);
    expect(drills[0]).toMatchObject({
      type: 'cloze',
      prompt: 'Das Mädchen _____ (heißen) Marie Wendt.',
      answer: 'heißt',
    });
    expect(drills[1]).toMatchObject({
      type: 'cloze',
      prompt: 'Sie _____ (sein) siebzehn Jahre alt.',
      answer: 'ist',
    });
  });
});

describe('CEFR tagging and C1/C2 seed packs', () => {
  it('assigns deterministic CEFR levels across vocab and lessons', () => {
    expect(estimateVocabCefr('gehen', 'verb', 'Verbs')).toBe('A1');
    expect(estimateVocabCefr('Haus', 'noun', 'Things')).toBe('A1');
    expect(estimateVocabCefr('Verantwortungsbewusstsein', 'compound', 'Compound Words')).toBe('C1');
    expect(estimateLessonCefr('notes1', 'General', 'CHAPTER 1', 1)).toBe('A1');
    expect(estimateLessonCefr('notes3', 'part3', 'Unit 21 Subjunctive I', 21)).toBe('C1');
  });

  it('provides valid C1/C2 vocab, grammar lessons, and quizzes with unique IDs', () => {
    const vocabIds = new Set(ADVANCED_VOCAB_SEED.map((v) => v.id));
    expect(vocabIds.size).toBe(ADVANCED_VOCAB_SEED.length);
    expect(ADVANCED_VOCAB_SEED.some((v) => v.cefr === 'C1')).toBe(true);
    expect(ADVANCED_VOCAB_SEED.some((v) => v.cefr === 'C2')).toBe(true);

    expect(ADVANCED_LESSONS_SEED.length).toBe(6);
    expect(ADVANCED_QUIZZES_SEED.length).toBeGreaterThanOrEqual(20);
  });

  it('provides 220+ balanced A1-C2 phrases, 60+ C2 vocab entries, 24 grammar units, 24 course modules, and 48+ tiered bot scenarios', () => {
    const combinedCurated = [...ADVANCED_VOCAB_SEED, ...PHRASES_A1_TO_C2_SEED];
    const uniqueIds = new Set(combinedCurated.map((v) => v.id));
    expect(uniqueIds.size).toBe(combinedCurated.length);
    expect(PHRASES_A1_TO_C2_SEED.length).toBeGreaterThanOrEqual(220);

    const c2CuratedCount = combinedCurated.filter((v) => v.cefr === 'C2').length;
    expect(c2CuratedCount).toBeGreaterThanOrEqual(60);

    // Grammar units: 24 units (4 per level), each with Quick Checks & Extra Notes
    expect(GRAMMAR_UNITS_SEED).toHaveLength(24);
    const unitIds = new Set(GRAMMAR_UNITS_SEED.map((u) => u.id));
    for (const u of GRAMMAR_UNITS_SEED) {
      expect(u.quickChecks.length).toBeGreaterThanOrEqual(2);
      expect(u.examples.length).toBeGreaterThanOrEqual(3);
      expect((GRAMMAR_UNIT_EXTRA_NOTES[u.id] ?? []).length).toBeGreaterThanOrEqual(3);
    }

    // note6 structured topic extraction
    const sheet = parseNote6Sheet(
      'das Badezimmer 72 bathroom.md',
      `DAS HAUS • HOME\ndas Badezimmer • bathroom\ndas Bidet | bidet`,
      'note6/das Badezimmer 72 bathroom.md',
    );
    expect(sheet).not.toBeNull();
    expect(sheet?.topicSet.topic).toBe('House');
    expect(sheet?.entries.some((e) => e.german === 'Bidet' && e.category === 'topic')).toBe(true);

    // Bot scenarios: >= 48 total and >= 8 per CEFR band across all 5 domains
    expect(ALL_BOT_SCENARIOS.length).toBeGreaterThanOrEqual(48);
    const scenarioIds = new Set(ALL_BOT_SCENARIOS.map((s) => s.id));
    expect(scenarioIds.size).toBe(ALL_BOT_SCENARIOS.length);

    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const) {
      expect(ALL_BOT_SCENARIOS.filter((s) => s.level === lvl).length).toBeGreaterThanOrEqual(8);
    }

    for (const sc of ALL_BOT_SCENARIOS) {
      expect(sc.steps.length).toBeGreaterThanOrEqual(3);
      for (const st of sc.steps) {
        expect(st.keyPhrases.length).toBeGreaterThanOrEqual(1);
      }
    }

    // Courses: 6 CEFR tracks, 24 modules referencing real grammar units and scenarios
    expect(COURSE_TRACKS_SEED).toHaveLength(6);
    const modules = COURSE_TRACKS_SEED.flatMap((t) => t.modules);
    expect(modules).toHaveLength(24);
    for (const m of modules) {
      expect(unitIds.has(m.grammarUnitId)).toBe(true);
      expect(scenarioIds.has(m.scenarioId)).toBe(true);
    }
  });
});
