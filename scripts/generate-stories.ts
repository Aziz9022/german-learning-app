import fs from 'node:fs/promises';
import path from 'node:path';
import type { CefrLevel } from '../src/types/content.ts';
import {
  STORY_GENRES,
  type StoryDetail,
  type StoryGenre,
  type StorySummary,
} from '../src/types/stories.ts';
import { STORY_TIER_TARGETS, toStorySummary, validateStoryDetail } from './lib/storySchema.ts';

const ROOT = process.cwd();
const SEED_STORIES_DIR = path.join(ROOT, 'scripts', 'data', 'stories');
const PUBLIC_STORIES_DIR = path.join(ROOT, 'public', 'data', 'stories');
const LEVELS: readonly CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const GEMINI_BATCH_MODEL = process.env.GEMINI_STORY_MODEL?.trim() || 'gemini-3.5-flash-lite';

interface CliOptions {
  level: CefrLevel | 'all';
  count: number;
  dryRun: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  let level: CefrLevel | 'all' = 'all';
  let count = 1;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--level' && argv[i + 1]) {
      const upper = argv[i + 1].toUpperCase();
      if (upper === 'ALL') {
        level = 'all';
      } else if (LEVELS.includes(upper as CefrLevel)) {
        level = upper as CefrLevel;
      } else {
        throw new Error(`Invalid --level "${argv[i + 1]}". Use A1..C2 or all.`);
      }
      i += 1;
    } else if (arg === '--count' && argv[i + 1]) {
      const parsed = Number.parseInt(argv[i + 1], 10);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 30) {
        throw new Error(`Invalid --count "${argv[i + 1]}". Must be between 1 and 30.`);
      }
      count = parsed;
      i += 1;
    }
  }

  return { level, count, dryRun };
}

async function readStoriesForLevel(level: CefrLevel): Promise<StoryDetail[]> {
  const filePath = path.join(SEED_STORIES_DIR, `${level.toLowerCase()}.json`);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as unknown[];
    const valid: StoryDetail[] = [];
    for (const item of parsed) {
      const check = validateStoryDetail(item);
      if (check.ok) valid.push(check.story);
    }
    return valid;
  } catch {
    return [];
  }
}

function buildStoryGenerationPrompt(
  level: CefrLevel,
  genre: StoryGenre,
  existingTitles: string[],
): string {
  const tier = STORY_TIER_TARGETS[level];
  const avoidance =
    existingTitles.length > 0
      ? `Avoid overlapping plots/titles with existing stories: ${existingTitles.slice(-12).join(' | ')}.`
      : '';

  return [
    `Write ONE original German graded-reader story at CEFR ${level} in genre "${genre}".`,
    `Target word count: between ${tier.minWords} and ${tier.maxWords} German words (${tier.paragraphCountHint}).`,
    `Target dialogue ratio: roughly ${Math.round(tier.targetDialogueRatio * 100)}% natural dialogue.`,
    `Grammar & style focus: ${tier.grammarFocus}.`,
    `Include rich natural idioms/collocations suitable for ${level}.`,
    avoidance,
    'Return ONLY strict JSON matching this exact shape (no markdown fences):',
    '{',
    '  "id": "story-slug-short-kebab",',
    '  "title": "German Title",',
    `  "cefr": "${level}",`,
    `  "genre": "${genre}",`,
    '  "summaryEn": "2-sentence English summary",',
    '  "wordGlosses": { "lowercase_german_word": "short English gloss" },',
    '  "paragraphs": [',
    '    { "id": "p1", "sentences": ["German sentence 1.", "German sentence 2."], "en": "Accurate natural English translation of paragraph 1." }',
    '  ],',
    '  "keyVocab": [ { "german": "Bäckerei", "article": "die", "english": "bakery" } ],',
    '  "idioms": [ { "phraseDe": "Stimmt so!", "meaningEn": "Keep the change!", "note": "Usage context" } ],',
    '  "quiz": [',
    '    { "id": "q1", "prompt": "German comprehension question?", "options": ["Option A", "Option B", "Option C"], "answer": "Option A", "explanation": "Short explanation." }',
    '  ]',
    '}',
    'Include at least 25 useful entries in wordGlosses, 4-5 keyVocab items (use null article for verbs/adjectives), 2-3 idioms, and exactly 3 comprehension quiz questions.',
  ].join('\n');
}

async function callGeminiStoryApi(apiKey: string, prompt: string): Promise<unknown> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_BATCH_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Gemini API HTTP ${response.status}: ${body.slice(0, 240)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!rawText) {
    throw new Error('Gemini API returned empty story payload');
  }
  return JSON.parse(rawText) as unknown;
}

async function rebuildStoryOutputs(): Promise<void> {
  await fs.mkdir(PUBLIC_STORIES_DIR, { recursive: true });
  const index: StorySummary[] = [];

  for (const level of LEVELS) {
    const stories = await readStoriesForLevel(level);
    const outShard = path.join(PUBLIC_STORIES_DIR, `${level.toLowerCase()}.json`);
    await fs.writeFile(outShard, JSON.stringify(stories, null, 2), 'utf8');
    for (const st of stories) {
      index.push(toStorySummary(st));
    }
  }

  await fs.writeFile(
    path.join(PUBLIC_STORIES_DIR, 'index.json'),
    JSON.stringify(index, null, 2),
    'utf8',
  );
}

async function main(): Promise<void> {
  const opts = parseCliArgs(process.argv.slice(2));
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';

  const levelsToProcess: CefrLevel[] = opts.level === 'all' ? [...LEVELS] : [opts.level];
  console.log('Current German Stories Inventory vs Target Quotas (105 total):');
  for (const lvl of LEVELS) {
    const existing = await readStoriesForLevel(lvl);
    const target = STORY_TIER_TARGETS[lvl].targetCount;
    console.log(`- ${lvl}: ${existing.length} / ${target} stories`);
  }

  if (opts.dryRun) {
    console.log('\n[dry-run] No API requests made.');
    return;
  }

  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY environment variable is required to generate stories (never hardcode keys).',
    );
  }

  await fs.mkdir(SEED_STORIES_DIR, { recursive: true });

  let addedTotal = 0;
  for (const lvl of levelsToProcess) {
    const stories = await readStoriesForLevel(lvl);
    const target = STORY_TIER_TARGETS[lvl].targetCount;
    const remainingCapacity = Math.max(0, target - stories.length);
    const toGenerate = Math.min(opts.count, remainingCapacity);

    if (toGenerate === 0) {
      console.log(`Skipping ${lvl}: already at target quota (${stories.length}/${target}).`);
      continue;
    }

    for (let i = 0; i < toGenerate; i++) {
      const genre = STORY_GENRES[(stories.length + i) % STORY_GENRES.length];
      const existingTitles = stories.map((s) => s.title);
      const prompt = buildStoryGenerationPrompt(lvl, genre, existingTitles);

      console.log(`Generating ${lvl} story (${i + 1}/${toGenerate}) [${genre}]...`);
      const raw = await callGeminiStoryApi(apiKey, prompt);
      const candidateObj =
        raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
      const uniqueId = `story-${lvl.toLowerCase()}-${Date.now().toString(36)}-${i + 1}`;
      const normalizedRaw = {
        ...candidateObj,
        id:
          typeof candidateObj.id === 'string' &&
          !stories.some((s) => s.id === candidateObj.id)
            ? candidateObj.id
            : uniqueId,
        cefr: lvl,
        genre: candidateObj.genre ?? genre,
        source: 'builtin',
      };

      const check = validateStoryDetail(normalizedRaw);
      if (!check.ok) {
        console.warn(`Skipped invalid generated story for ${lvl}: ${check.error}`);
        continue;
      }

      stories.push(check.story);
      addedTotal += 1;

      const seedPath = path.join(SEED_STORIES_DIR, `${lvl.toLowerCase()}.json`);
      await fs.writeFile(seedPath, JSON.stringify(stories, null, 2), 'utf8');
      await new Promise((r) => setTimeout(r, 1200));
    }
  }

  await rebuildStoryOutputs();
  console.log(`\nDone. Added ${addedTotal} validated stories and updated public/data/stories/*.json.`);
}

main().catch((err) => {
  console.error('Story generation failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
