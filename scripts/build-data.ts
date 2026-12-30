import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CefrCounts,
  CollectionId,
  DataQaReport,
  LessonDetail,
  LessonSummary,
  QaIssue,
  QuizItem,
  VocabItem,
  VocabType,
} from '../src/types/content.ts';
import { ADVANCED_LESSONS_SEED } from './data/c1C2LessonsSeed.ts';
import { ADVANCED_QUIZZES_SEED } from './data/c1C2QuizzesSeed.ts';
import { ADVANCED_VOCAB_SEED } from './data/c1C2VocabSeed.ts';
import { BOT_SCENARIOS_SEED } from './lib/botScenariosSeed.ts';
import { emptyCefrCounts, estimateLessonCefr, estimateVocabCefr } from './lib/cefrTagger.ts';
import {
  cleanLessonMarkdown,
  extractNotes3ClozeDrills,
  extractSummary,
  parseFrontmatter,
  parseNote6FilenameMetadata,
  parseNotes2File,
  parseNotes3AnswerKey,
  slugify,
} from './lib/parsers.ts';

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, 'notes2-markdown-2026-12-29');
const SOURCE_ASSETS_DIR = path.join(SOURCE_DIR, 'assets');
const PUBLIC_DATA_DIR = path.join(ROOT, 'public', 'data');
const PUBLIC_LESSONS_DIR = path.join(PUBLIC_DATA_DIR, 'lessons');
const PUBLIC_ASSETS_DIR = path.join(ROOT, 'public', 'assets');

const DECORATIVE_MAX_BYTES = 600;
const DECORATIVE_MIN_REFS = 2;

const NOTES2_FILES: Array<{ relPath: string; category: string; type: VocabType }> = [
  { relPath: 'notes2/NOUNS/PEOPLE.md', category: 'People', type: 'noun' },
  { relPath: 'notes2/NOUNS/PLACES.md', category: 'Places', type: 'noun' },
  { relPath: 'notes2/NOUNS/THINGS.md', category: 'Things', type: 'noun' },
  { relPath: 'notes2/VERBS/VERBS.md', category: 'Verbs', type: 'verb' },
  { relPath: 'notes2/ADJECTIVES/ADJECTIVES.md', category: 'Adjectives', type: 'adjective' },
  { relPath: 'notes2/COMPOUND WORDS/COMPOUND WORDS.md', category: 'Compound Words', type: 'compound' },
];

const LESSON_COLLECTIONS: Array<Exclude<CollectionId, 'advanced'>> = [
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

function getLessonOrder(
  collection: CollectionId,
  section: string,
  filename: string,
  fallbackIndex: number,
): number {
  const chapterMatch = filename.match(/chapter\s+(\d+)/i);
  if (chapterMatch) {
    const subMatch = section.match(/subnote(\d+)/i);
    const subOffset = subMatch ? Number(subMatch[1]) * 100 : 0;
    return subOffset + Number(chapterMatch[1]);
  }
  const unitMatch = filename.match(/unit\s+(\d+)/i);
  if (unitMatch) {
    return Number(unitMatch[1]);
  }
  const leadingNum = filename.match(/^(\d+)\s+/);
  if (leadingNum) {
    return Number(leadingNum[1]);
  }
  if (collection === 'note4' && /^subnote\d+\.md$/i.test(filename)) {
    return Number(filename.match(/\d+/)?.[0] ?? 0) * 100;
  }
  return 1000 + fallbackIndex;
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

  // 2. Cloze items: include ALL advanced C1/C2 items + up to 600 notes2 items
  const clozeCandidates = vocab.filter(
    (v) => v.targetWord && v.exampleDe.includes(v.targetWord) && v.targetWord.length >= 2,
  );
  const advCloze = clozeCandidates.filter((v) => v.id.startsWith('adv-'));
  const baseCloze = clozeCandidates.filter((v) => !v.id.startsWith('adv-')).slice(0, 600);

  for (const item of [...baseCloze, ...advCloze]) {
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

  // 3. Deterministic MCQ items: 400 base entries + ALL advanced C1/C2 entries
  const baseMcqPool = vocab.filter((v) => !v.id.startsWith('adv-')).slice(0, 400);
  const advMcqPool = vocab.filter((v) => v.id.startsWith('adv-'));
  const mcqPool = [...baseMcqPool, ...advMcqPool];

  for (let i = 0; i < mcqPool.length; i++) {
    const item = mcqPool[i];
    const distractors: string[] = [];
    const sameCategoryPool = vocab.filter(
      (v) => v.id !== item.id && v.category === item.category && v.english !== item.english,
    );
    const fallbackPool = sameCategoryPool.length >= 3 ? sameCategoryPool : vocab;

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
  const knownAssets = new Set<string>();
  const assetSizes = new Map<string, number>();

  for (const entry of assetEntries) {
    if (entry.isFile() && entry.name.toLowerCase().endsWith('.webp')) {
      knownAssets.add(entry.name);
      const stat = await fs.stat(path.join(SOURCE_ASSETS_DIR, entry.name));
      assetSizes.set(entry.name, stat.size);
    }
  }

  const assetRefCounts = new Map<string, number>();
  const collectionFiles = new Map<Exclude<CollectionId, 'advanced'>, string[]>();
  let totalSourceMd = NOTES2_FILES.length;

  for (const col of LESSON_COLLECTIONS) {
    const files = await walkMarkdownFiles(path.join(SOURCE_DIR, col));
    collectionFiles.set(col, files);
    totalSourceMd += files.length;

    for (const file of files) {
      const content = await fs.readFile(file, 'utf8');
      for (const match of content.matchAll(/!\[[^\]]*\]\(([^)]+\.webp)\)/gi)) {
        const fname = path.basename(match[1].trim());
        assetRefCounts.set(fname, (assetRefCounts.get(fname) ?? 0) + 1);
      }
    }
  }

  const decorativeAssets = new Set<string>();
  for (const [fname, count] of assetRefCounts.entries()) {
    const size = assetSizes.get(fname) ?? Number.MAX_SAFE_INTEGER;
    if (count >= DECORATIVE_MIN_REFS && size < DECORATIVE_MAX_BYTES) {
      decorativeAssets.add(fname);
    }
  }

  await fs.rm(PUBLIC_DATA_DIR, { recursive: true, force: true });
  await fs.rm(PUBLIC_ASSETS_DIR, { recursive: true, force: true });
  await fs.mkdir(PUBLIC_LESSONS_DIR, { recursive: true });
  await fs.mkdir(PUBLIC_ASSETS_DIR, { recursive: true });

  // Parse notes2 into vocab.json
  const vocabItems: VocabItem[] = [];
  const malformedEntries: QaIssue[] = [];
  let notes2Count = 0;

  for (const spec of NOTES2_FILES) {
    const fullPath = path.join(ROOT, 'notes2-markdown-2026-12-29', spec.relPath);
    const raw = await fs.readFile(fullPath, 'utf8');
    const { items, issues } = parseNotes2File(raw, spec.category, spec.type, spec.relPath);
    vocabItems.push(...items);
    malformedEntries.push(...issues);
    notes2Count += items.length;
  }

  // Parse notes3 Answer Key
  const answerKeyPath = path.join(SOURCE_DIR, 'notes3', 'Answer Key', 'Answer Key.md');
  const answerKeyRaw = await fs.readFile(answerKeyPath, 'utf8');
  const notes3AnswerKey = parseNotes3AnswerKey(answerKeyRaw);
  const notes3Drills: QuizItem[] = [];

  const lessons: LessonSummary[] = [];
  const usedLessonIds = new Set<string>();
  const keptAssetSet = new Set<string>();
  let totalStrippedHtml = 0;
  let totalFilteredIcons = 0;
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

  for (const col of LESSON_COLLECTIONS) {
    const files = collectionFiles.get(col) ?? [];
    let colStripped = 0;
    let colFilteredIcons = 0;
    let colKeptImages = 0;
    let colLessons = 0;

    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx];
      const relFromArchive = path.relative(SOURCE_DIR, file).replace(/\\/g, '/');
      const relFromCol = path.relative(path.join(SOURCE_DIR, col), file).replace(/\\/g, '/');
      const raw = await fs.readFile(file, 'utf8');
      const { meta, body } = parseFrontmatter(raw);

      const fileName = path.basename(file);
      const sectionDir = path.dirname(relFromCol);
      const section = sectionDir === '.' ? 'General' : sectionDir.replace(/\\/g, ' / ');
      const title = meta.title?.trim() || fileName.replace(/\.md$/i, '');

      if (col === 'notes3' && !relFromArchive.includes('Answer Key')) {
        notes3Drills.push(
          ...extractNotes3ClozeDrills(raw, notes3AnswerKey, relFromArchive, title),
        );
      }

      const tags: string[] = [col];
      if (col === 'note6') {
        const parsedTopic = parseNote6FilenameMetadata(fileName);
        if (parsedTopic) {
          tags.push(parsedTopic.gender);
          const topicVocabId = `note6-${slugify(parsedTopic.german)}`;
          if (!vocabItems.some((v) => v.id === topicVocabId)) {
            vocabItems.push({
              id: topicVocabId,
              german: parsedTopic.german,
              article: parsedTopic.article,
              gender: parsedTopic.gender,
              type: 'noun',
              cefr: estimateVocabCefr(parsedTopic.german, 'noun', 'Visual Topics'),
              english: parsedTopic.english,
              exampleDe: `${parsedTopic.article} ${parsedTopic.german}`,
              exampleEn: parsedTopic.english,
              category: 'Visual Topics',
              tags: ['note6', 'visual-topic'],
              source: relFromArchive,
            });
            note6TopicVocabAdded += 1;
          }
        }
      }

      const { cleaned, strippedHtmlLinks, filteredIcons, keptImages } = cleanLessonMarkdown(
        body,
        {
          collection: col,
          decorativeAssets,
          knownAssets,
        },
      );

      for (const img of keptImages) {
        keptAssetSet.add(img);
      }

      colStripped += strippedHtmlLinks;
      colFilteredIcons += filteredIcons;
      colKeptImages += keptImages.length;

      let lessonId = `${col}-${slugify(relFromCol.replace(/\.md$/i, ''))}`;
      while (usedLessonIds.has(lessonId)) {
        lessonId = `${lessonId}-dup`;
      }
      usedLessonIds.add(lessonId);

      const order = getLessonOrder(col, section, fileName, idx);
      const cefr = estimateLessonCefr(col, section, title, order);
      const contentPath = `data/lessons/${lessonId}.json`;
      const summary: LessonSummary = {
        id: lessonId,
        collection: col,
        section,
        title,
        order,
        cefr,
        summary: extractSummary(cleaned, title),
        tags,
        contentPath,
        imageCount: keptImages.length,
        sourcePath: relFromArchive,
      };

      const detail: LessonDetail = {
        ...summary,
        markdown: cleaned,
      };

      await fs.writeFile(
        path.join(PUBLIC_LESSONS_DIR, `${lessonId}.json`),
        JSON.stringify(detail, null, 2),
        'utf8',
      );

      lessons.push(summary);
      colLessons += 1;
    }

    totalStrippedHtml += colStripped;
    totalFilteredIcons += colFilteredIcons;

    reportCollections[col] = {
      markdownFiles: files.length,
      lessonsIndexed: colLessons,
      strippedHtmlLinks: colStripped,
      filteredIconRefs: colFilteredIcons,
      keptImageRefs: colKeptImages,
    };
  }

  // Add curated C1/C2 vocabulary pack
  vocabItems.push(...ADVANCED_VOCAB_SEED);

  // Add curated C1/C2 grammar lessons
  for (const advLesson of ADVANCED_LESSONS_SEED) {
    const contentPath = `data/lessons/${advLesson.id}.json`;
    const summary: LessonSummary = {
      id: advLesson.id,
      collection: 'advanced',
      section: 'C1–C2 Advanced Grammar',
      title: advLesson.title,
      order: advLesson.order,
      cefr: advLesson.cefr,
      summary: advLesson.summary,
      tags: advLesson.tags,
      contentPath,
      imageCount: 0,
      sourcePath: 'scripts/data/c1C2LessonsSeed.ts',
    };
    const detail: LessonDetail = {
      ...summary,
      markdown: advLesson.markdown,
    };
    await fs.writeFile(
      path.join(PUBLIC_LESSONS_DIR, `${advLesson.id}.json`),
      JSON.stringify(detail, null, 2),
      'utf8',
    );
    lessons.push(summary);
  }

  reportCollections.advanced = {
    markdownFiles: 0,
    lessonsIndexed: ADVANCED_LESSONS_SEED.length,
    vocabParsed: ADVANCED_VOCAB_SEED.length,
    strippedHtmlLinks: 0,
    filteredIconRefs: 0,
    keptImageRefs: 0,
  };

  lessons.sort((a, b) =>
    a.collection === b.collection
      ? a.order - b.order || a.title.localeCompare(b.title, 'en', { numeric: true })
      : a.collection.localeCompare(b.collection),
  );

  // Copy substantive referenced .webp files
  let copiedAssets = 0;
  for (const img of keptAssetSet) {
    await fs.copyFile(path.join(SOURCE_ASSETS_DIR, img), path.join(PUBLIC_ASSETS_DIR, img));
    copiedAssets += 1;
  }

  // Build quizzes.json combining notes2/advanced vocab drills + notes3 drills + curated C1/C2 grammar drills
  const vocabQuizzes = buildVocabQuizzes(vocabItems);
  const quizzes: QuizItem[] = [...vocabQuizzes, ...notes3Drills, ...ADVANCED_QUIZZES_SEED];
  const advVocabQuizCount = vocabQuizzes.filter((q) => q.id.includes('adv-')).length;
  const totalAdvQuizzes = advVocabQuizCount + ADVANCED_QUIZZES_SEED.length;

  const cefrBreakdown = {
    vocab: countByCefr(vocabItems),
    lessons: countByCefr(lessons),
    quizzes: countByCefr(quizzes),
  };

  const report: DataQaReport = {
    generatedAt: new Date().toISOString(),
    totals: {
      sourceMarkdownFiles: totalSourceMd,
      sourceAssets: knownAssets.size,
      vocabEntries: vocabItems.length,
      note6TopicVocabAdded,
      advancedVocabAdded: ADVANCED_VOCAB_SEED.length,
      lessonsIndexed: lessons.length,
      advancedLessonsAdded: ADVANCED_LESSONS_SEED.length,
      quizzesGenerated: quizzes.length,
      advancedQuizzesAdded: totalAdvQuizzes,
      botScenariosGenerated: BOT_SCENARIOS_SEED.length,
      strippedHtmlLinks: totalStrippedHtml,
      filteredDecorativeIconRefs: totalFilteredIcons,
      uniqueDecorativeIconsFiltered: decorativeAssets.size,
      substantiveAssetsCopied: copiedAssets,
      malformedEntriesLogged: malformedEntries.length,
    },
    cefrBreakdown,
    collections: reportCollections,
    malformedEntries,
    warnings: [
      'note5 PDF-extracted text may retain minor concatenated words where source spacing was absent.',
      'note6 visual dictionary pages are preserved conservatively as topic sheets.',
    ],
  };

  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'vocab.json'),
    JSON.stringify(vocabItems, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'lessons.json'),
    JSON.stringify(lessons, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'quizzes.json'),
    JSON.stringify(quizzes, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'botScenarios.json'),
    JSON.stringify(BOT_SCENARIOS_SEED, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(PUBLIC_DATA_DIR, 'data-qa-report.json'),
    JSON.stringify(report, null, 2),
    'utf8',
  );

  const elapsed = ((Date.now() - startMs) / 1000).toFixed(2);
  console.log(`Data pipeline completed in ${elapsed}s`);
  console.log(
    `- Vocab entries: ${vocabItems.length} (incl. ${note6TopicVocabAdded} note6 topics + ${ADVANCED_VOCAB_SEED.length} C1/C2 pack)`,
  );
  console.log(
    `- Lessons indexed: ${lessons.length} (incl. ${ADVANCED_LESSONS_SEED.length} C1/C2 grammar modules)`,
  );
  console.log(
    `- Quizzes generated: ${quizzes.length} (incl. ${notes3Drills.length} notes3 + ${totalAdvQuizzes} B2-C2)`,
  );
  console.log(`- CEFR Vocab:`, cefrBreakdown.vocab);
  console.log(`- CEFR Lessons:`, cefrBreakdown.lessons);
  console.log(`- CEFR Quizzes:`, cefrBreakdown.quizzes);
}

main().catch((err) => {
  console.error('Data pipeline failed:', err);
  process.exit(1);
});
