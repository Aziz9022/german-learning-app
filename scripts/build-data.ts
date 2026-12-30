import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CefrCounts,
  CefrLevel,
  CollectionId,
  DataQaReport,
  DomainTrack,
  GrammarUnit,
  QaIssue,
  QuizItem,
  TopicSet,
  VocabItem,
  VocabType,
} from '../src/types/content.ts';
import type { StoryDetail, StorySummary } from '../src/types/stories.ts';
import { ALL_BOT_SCENARIOS } from './data/botScenarios/index.ts';
import { ADVANCED_QUIZZES_SEED } from './data/c1C2QuizzesSeed.ts';
import { ADVANCED_VOCAB_SEED } from './data/c1C2VocabSeed.ts';
import { COURSE_TRACKS_SEED } from './data/coursesSeed.ts';
import { GRAMMAR_UNIT_EXTRA_NOTES } from './data/grammarUnitNotesSeed.ts';
import { GRAMMAR_UNITS_SEED } from './data/grammarUnitsSeed.ts';
import { PHRASES_A1_TO_C2_SEED } from './data/phrasesA1ToC2Seed.ts';
import { emptyCefrCounts } from './lib/cefrTagger.ts';
import { toStorySummary, validateStoryDetail } from './lib/storySchema.ts';
import {
  extractNotes3ClozeDrills,
  parseFrontmatter,
  parseNote6Sheet,
  parseNotes2File,
  parseNotes3AnswerKey,
  stripDeadHtmlLinks,
} from './lib/parsers.ts';

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, 'notes2-markdown-2026-12-29');
const SOURCE_ASSETS_DIR = path.join(SOURCE_DIR, 'assets');
const PUBLIC_DATA_DIR = path.join(ROOT, 'public', 'data');
const PUBLIC_ASSETS_DIR = path.join(ROOT, 'public', 'assets');

const NOTES2_FILES: Array<{ relPath: string; category: string; type: VocabType }> = [
  { relPath: 'notes2/NOUNS/PEOPLE.md', category: 'People', type: 'noun' },
  { relPath: 'notes2/NOUNS/PLACES.md', category: 'Places', type: 'noun' },
  { relPath: 'notes2/NOUNS/THINGS.md', category: 'Things', type: 'noun' },
  { relPath: 'notes2/VERBS/VERBS.md', category: 'Verbs', type: 'verb' },
  { relPath: 'notes2/ADJECTIVES/ADJECTIVES.md', category: 'Adjectives', type: 'adjective' },
  { relPath: 'notes2/COMPOUND WORDS/COMPOUND WORDS.md', category: 'Compound Words', type: 'compound' },
];

const SOURCE_COLLECTIONS: Array<Exclude<CollectionId, 'advanced'>> = [
  'notes1',
  'notes3',
  'note4',
  'note5',
  'note6',
];

async function walkMarkdownFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkMarkdownFiles(full)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      files.push(full);
    }
  }
  return files.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

function isCuratedSeedItem(item: VocabItem): boolean {
  return item.id.startsWith('adv-') || item.id.startsWith('phr-');
}

function buildVocabQuizzes(vocab: VocabItem[]): QuizItem[] {
  const quizzes: QuizItem[] = [];

  // 1. Article Blitz items from nouns/compounds with known singular der/die/das
  const articleCandidates = vocab.filter(
    (v) =>
      (v.type === 'noun' || v.type === 'compound') &&
      v.article !== null &&
      !v.tags.includes('plural'),
  );
  for (const item of articleCandidates) {
    quizzes.push({
      id: `art-${item.id}`,
      type: 'article',
      cefr: item.cefr,
      prompt: item.german,
      hint: item.english,
      options: ['der', 'die', 'das'],
      answer: item.article!,
      explanation: `${item.article} ${item.german} — "${item.english}" (${item.gender}). Example: ${item.exampleDe}`,
      sourceRef: item.source,
      category: item.category,
    });
  }

  // 2. Cloze items: ALL curated advanced/phrase items + up to 600 notes2 items
  const clozeCandidates = vocab.filter(
    (v) => v.targetWord && v.exampleDe.includes(v.targetWord) && v.targetWord.length >= 2,
  );
  const curatedCloze = clozeCandidates.filter(isCuratedSeedItem);
  const baseCloze = clozeCandidates.filter((v) => !isCuratedSeedItem(v)).slice(0, 600);

  for (const item of [...baseCloze, ...curatedCloze]) {
    const escaped = item.targetWord!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const blanked = item.exampleDe.replace(new RegExp(escaped), '_____');
    if (blanked !== item.exampleDe) {
      quizzes.push({
        id: `cloze-${item.id}`,
        type: 'cloze',
        cefr: item.cefr,
        prompt: blanked,
        hint: `${item.english} — "${item.exampleEn}"`,
        answer: item.targetWord!,
        explanation: `Full sentence: "${item.exampleDe}" (${item.exampleEn})`,
        sourceRef: item.source,
        category: item.category,
      });
    }
  }

  // 3. Deterministic MCQ items: 400 base entries + ALL curated advanced/phrase entries
  const baseMcqPool = vocab.filter((v) => !isCuratedSeedItem(v)).slice(0, 400);
  const curatedMcqPool = vocab.filter(isCuratedSeedItem);
  const mcqPool = [...baseMcqPool, ...curatedMcqPool];

  for (let i = 0; i < mcqPool.length; i++) {
    const item = mcqPool[i];
    const distractors: string[] = [];
    const sameCategoryPool = vocab.filter(
      (v) =>
        v.id !== item.id &&
        v.category === item.category &&
        v.cefr === item.cefr &&
        v.english !== item.english,
    );
    const sameCatAnyLevel = vocab.filter(
      (v) => v.id !== item.id && v.category === item.category && v.english !== item.english,
    );
    const fallbackPool =
      sameCategoryPool.length >= 3
        ? sameCategoryPool
        : sameCatAnyLevel.length >= 3
          ? sameCatAnyLevel
          : vocab;

    for (let offset = 1; distractors.length < 3 && offset < fallbackPool.length * 2; offset++) {
      const candidate = fallbackPool[(i + offset * 7) % fallbackPool.length];
      if (candidate.english !== item.english && !distractors.includes(candidate.english)) {
        distractors.push(candidate.english);
      }
    }

    if (distractors.length === 3) {
      const pos = i % 4;
      const options = [...distractors];
      options.splice(pos, 0, item.english);
      quizzes.push({
        id: `mcq-${item.id}`,
        type: 'mcq',
        cefr: item.cefr,
        prompt: item.article ? `${item.article} ${item.german}` : item.german,
        options,
        answer: item.english,
        explanation: `${item.german} = ${item.english}. Example: ${item.exampleDe}`,
        sourceRef: item.source,
        category: item.category,
      });
    }
  }

  return quizzes;
}

function countByCefr<T extends { cefr: keyof CefrCounts }>(items: T[]): CefrCounts {
  const counts = emptyCefrCounts();
  for (const item of items) {
    counts[item.cefr] = (counts[item.cefr] ?? 0) + 1;
  }
  return counts;
}

async function main(): Promise<void> {
  const startMs = Date.now();

  await fs.access(SOURCE_DIR);
  const assetEntries = await fs.readdir(SOURCE_ASSETS_DIR, { withFileTypes: true });
  let sourceAssetsCount = 0;
  for (const entry of assetEntries) {
    if (entry.isFile() && entry.name.toLowerCase().endsWith('.webp')) {
      sourceAssetsCount += 1;
    }
  }

  // Ensure ZERO raw lessons/*.json or raw assets/*.webp remain in public/
  await fs.rm(PUBLIC_DATA_DIR, { recursive: true, force: true });
  await fs.rm(PUBLIC_ASSETS_DIR, { recursive: true, force: true });
  await fs.mkdir(PUBLIC_DATA_DIR, { recursive: true });

  // 1. Parse notes2 into vocab.json
  const vocabItems: VocabItem[] = [];
  const seenVocabIds = new Set<string>();
  const malformedEntries: QaIssue[] = [];
  let notes2Count = 0;

  for (const spec of NOTES2_FILES) {
    const fullPath = path.join(SOURCE_DIR, spec.relPath);
    const raw = await fs.readFile(fullPath, 'utf8');
    const { items, issues } = parseNotes2File(raw, spec.category, spec.type, spec.relPath);
    for (const item of items) {
      vocabItems.push(item);
      seenVocabIds.add(item.id);
    }
    malformedEntries.push(...issues);
    notes2Count += items.length;
  }

  // 2. Analyze notes3 Answer Key & cloze drills + note6 thematic dictionary sheets
  const answerKeyPath = path.join(SOURCE_DIR, 'notes3', 'Answer Key', 'Answer Key.md');
  const answerKeyRaw = await fs.readFile(answerKeyPath, 'utf8');
  const notes3AnswerKey = parseNotes3AnswerKey(answerKeyRaw);
  const notes3Drills: QuizItem[] = [];

  const topicSets: TopicSet[] = [];
  let totalSourceMd = NOTES2_FILES.length;
  let totalStrippedHtml = 0;
  let note6TopicVocabAdded = 0;

  const reportCollections: DataQaReport['collections'] = {
    notes2: {
      markdownFiles: NOTES2_FILES.length,
      vocabParsed: notes2Count,
      strippedHtmlLinks: 0,
      filteredIconRefs: 0,
      keptImageRefs: 0,
    },
  };

  for (const col of SOURCE_COLLECTIONS) {
    const files = await walkMarkdownFiles(path.join(SOURCE_DIR, col));
    totalSourceMd += files.length;
    let colStripped = 0;
    let colVocab = 0;

    for (const file of files) {
      const relFromArchive = path.relative(SOURCE_DIR, file).replace(/\\/g, '/');
      const raw = await fs.readFile(file, 'utf8');
      const { meta, body } = parseFrontmatter(raw);
      const fileName = path.basename(file);
      const title = meta.title?.trim() || fileName.replace(/\.md$/i, '');

      const { strippedCount } = stripDeadHtmlLinks(body);
      colStripped += strippedCount;

      if (col === 'notes3' && !relFromArchive.includes('Answer Key')) {
        notes3Drills.push(
          ...extractNotes3ClozeDrills(raw, notes3AnswerKey, relFromArchive, title),
        );
      }

      if (col === 'note6') {
        const parsed = parseNote6Sheet(fileName, body, relFromArchive);
        if (parsed) {
          const linkedVocabIds: string[] = [];
          for (const entry of parsed.entries) {
            linkedVocabIds.push(entry.id);
            if (!seenVocabIds.has(entry.id)) {
              seenVocabIds.add(entry.id);
              vocabItems.push(entry);
              note6TopicVocabAdded += 1;
              colVocab += 1;
            }
          }
          topicSets.push({
            ...parsed.topicSet,
            vocabIds: linkedVocabIds,
          });
        }
      }
    }

    totalStrippedHtml += colStripped;
    reportCollections[col] = {
      markdownFiles: files.length,
      ...(colVocab > 0 ? { vocabParsed: colVocab } : {}),
      strippedHtmlLinks: colStripped,
      filteredIconRefs: 0,
      keptImageRefs: 0,
    };
  }

  topicSets.sort((a, b) => a.topic.localeCompare(b.topic) || a.titleDe.localeCompare(b.titleDe, 'de'));

  // 3. Merge curated C1/C2 and balanced A1-C2 phrase packs
  for (const item of [...ADVANCED_VOCAB_SEED, ...PHRASES_A1_TO_C2_SEED]) {
    if (!seenVocabIds.has(item.id)) {
      seenVocabIds.add(item.id);
      vocabItems.push(item);
    }
  }

  // 4. Enrich structured Grammar Units with Extra Notes (without raw lesson paths)
  const grammarUnits: GrammarUnit[] = GRAMMAR_UNITS_SEED.map((unit) => {
    const rest = { ...unit };
    delete rest.referenceLessonIds;
    return {
      ...rest,
      extraNotes: GRAMMAR_UNIT_EXTRA_NOTES[unit.id] ?? [
        `Practice "${unit.title}" alongside ${unit.cefr} Flashcards and Role-Play scenarios.`,
      ],
    };
  });

  // 5. Validate Course Modules referential integrity
  const unitIdSet = new Set(grammarUnits.map((u) => u.id));
  const scenarioIdSet = new Set(ALL_BOT_SCENARIOS.map((s) => s.id));
  let totalCourseModules = 0;

  for (const track of COURSE_TRACKS_SEED) {
    for (const mod of track.modules) {
      totalCourseModules += 1;
      if (!unitIdSet.has(mod.grammarUnitId)) {
        throw new Error(`Course module "${mod.id}" references missing grammarUnitId "${mod.grammarUnitId}"`);
      }
      if (!scenarioIdSet.has(mod.scenarioId)) {
        throw new Error(`Course module "${mod.id}" references missing scenarioId "${mod.scenarioId}"`);
      }
    }
  }

  // 6. Build quizzes.json
  const vocabQuizzes = buildVocabQuizzes(vocabItems);
  const quizzes: QuizItem[] = [...vocabQuizzes, ...notes3Drills, ...ADVANCED_QUIZZES_SEED];
  const curatedQuizCount =
    vocabQuizzes.filter((q) => q.id.includes('adv-') || q.id.includes('phr-')).length +
    ADVANCED_QUIZZES_SEED.length;

  const phraseItems = vocabItems.filter((v) => v.type === 'phrase');
  const botCounts = emptyCefrCounts();
  const domainCounts: Record<DomainTrack, number> = {
    'Daily Life & Travel': 0,
    'Tech & Engineering': 0,
    'Finance & Business': 0,
    'Sports & Fitness': 0,
    'Academic & Debate': 0,
  };
  for (const sc of ALL_BOT_SCENARIOS) {
    botCounts[sc.level] = (botCounts[sc.level] ?? 0) + 1;
    domainCounts[sc.domain] = (domainCounts[sc.domain] ?? 0) + 1;
  }

  const cefrBreakdown = {
    vocab: countByCefr(vocabItems),
    phrases: countByCefr(phraseItems),
    lessons: emptyCefrCounts(),
    grammarUnits: countByCefr(grammarUnits),
    quizzes: countByCefr(quizzes),
    botScenarios: botCounts,
    stories: emptyCefrCounts(),
  };

  // 7. Build sharded story library under public/data/stories/
  const seedStoriesDir = path.join(ROOT, 'scripts', 'data', 'stories');
  const publicStoriesDir = path.join(PUBLIC_DATA_DIR, 'stories');
  await fs.mkdir(publicStoriesDir, { recursive: true });
  const storyIndex: StorySummary[] = [];
  const storyLevels: readonly CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  for (const lvl of storyLevels) {
    const shardPath = path.join(seedStoriesDir, `${lvl.toLowerCase()}.json`);
    let validatedStories: StoryDetail[] = [];
    try {
      const rawShard = await fs.readFile(shardPath, 'utf8');
      const parsedShard = JSON.parse(rawShard) as unknown[];
      const validList: StoryDetail[] = [];
      for (const candidate of parsedShard) {
        const res = validateStoryDetail(candidate);
        if (res.ok) {
          validList.push(res.story);
          storyIndex.push(toStorySummary(res.story));
        } else {
          malformedEntries.push({
            source: `scripts/data/stories/${lvl.toLowerCase()}.json`,
            reason: res.error,
            rawLine: JSON.stringify(candidate).slice(0, 120),
          });
        }
      }
      validatedStories = validList;
    } catch {
      validatedStories = [];
    }
    cefrBreakdown.stories[lvl] = validatedStories.length;
    await fs.writeFile(
      path.join(publicStoriesDir, `${lvl.toLowerCase()}.json`),
      JSON.stringify(validatedStories, null, 2),
      'utf8',
    );
  }

  await fs.writeFile(
    path.join(publicStoriesDir, 'index.json'),
    JSON.stringify(storyIndex, null, 2),
    'utf8',
  );

  const report: DataQaReport = {
    generatedAt: new Date().toISOString(),
    totals: {
      sourceMarkdownFiles: totalSourceMd,
      sourceAssets: sourceAssetsCount,
      vocabEntries: vocabItems.length,
      phrasesTotal: phraseItems.length,
      note6TopicVocabAdded,
      advancedVocabAdded: ADVANCED_VOCAB_SEED.length,
      phrasesPackAdded: PHRASES_A1_TO_C2_SEED.length,
      topicsGenerated: topicSets.length,
      lessonsIndexed: 0,
      advancedLessonsAdded: 0,
      grammarUnitsGenerated: grammarUnits.length,
      courseModulesGenerated: totalCourseModules,
      quizzesGenerated: quizzes.length,
      advancedQuizzesAdded: curatedQuizCount,
      botScenariosGenerated: ALL_BOT_SCENARIOS.length,
      storiesGenerated: storyIndex.length,
      strippedHtmlLinks: totalStrippedHtml,
      filteredDecorativeIconRefs: 0,
      uniqueDecorativeIconsFiltered: 0,
      substantiveAssetsCopied: 0,
      malformedEntriesLogged: malformedEntries.length,
    },
    cefrBreakdown,
    domainBreakdown: domainCounts,
    collections: reportCollections,
    malformedEntries,
    warnings: [
      'Raw Markdown notes and .webp ebook assets remain build-time only and are excluded from public/ and dist/.',
    ],
  };

  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'vocab.json'),
    JSON.stringify(vocabItems, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'topics.json'),
    JSON.stringify(topicSets, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'grammarUnits.json'),
    JSON.stringify(grammarUnits, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'courses.json'),
    JSON.stringify(COURSE_TRACKS_SEED, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'quizzes.json'),
    JSON.stringify(quizzes, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'botScenarios.json'),
    JSON.stringify(ALL_BOT_SCENARIOS, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'data-qa-report.json'),
    JSON.stringify(report, null, 2),
    'utf8',
  );

  const elapsed = ((Date.now() - startMs) / 1000).toFixed(2);
  console.log(`Data pipeline completed in ${elapsed}s (zero raw .md/.webp exported)`);
  console.log(`- Vocab entries: ${vocabItems.length} (Topics vocab: ${note6TopicVocabAdded}, Phrases: ${phraseItems.length}, C2: ${cefrBreakdown.vocab.C2})`);
  console.log(`- Topic Sets: ${topicSets.length} | Grammar Units: ${grammarUnits.length} | Course Modules: ${totalCourseModules}`);
  console.log(`- Bot Scenarios: ${ALL_BOT_SCENARIOS.length} | Quizzes: ${quizzes.length} | Stories: ${storyIndex.length}`);
}

main().catch((err) => {
  console.error('Data pipeline failed:', err);
  process.exit(1);
});
