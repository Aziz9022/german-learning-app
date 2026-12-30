import type { CefrLevel } from '../types/content';
import type { StoryDetail, StoryGenre, StorySummary } from '../types/stories';
import { assetUrl } from './assets';
import { saveLocalStory } from './storyDb';

let cachedStoryIndex: StorySummary[] | null = null;
const cachedLevelStories = new Map<CefrLevel, StoryDetail[]>();

export function clearStoryCache(): void {
  cachedStoryIndex = null;
  cachedLevelStories.clear();
}

export async function loadStoryIndex(): Promise<StorySummary[]> {
  if (cachedStoryIndex) return cachedStoryIndex;
  const response = await fetch(assetUrl('data/stories/index.json'));
  if (!response.ok) {
    throw new Error(`Failed to load story index (${response.status})`);
  }
  const data = (await response.json()) as StorySummary[];
  cachedStoryIndex = data;
  return data;
}

export async function loadStoriesByLevel(cefr: CefrLevel): Promise<StoryDetail[]> {
  const cached = cachedLevelStories.get(cefr);
  if (cached) return cached;
  const response = await fetch(assetUrl(`data/stories/${cefr.toLowerCase()}.json`));
  if (!response.ok) {
    throw new Error(`Failed to load ${cefr} stories (${response.status})`);
  }
  const data = (await response.json()) as StoryDetail[];
  cachedLevelStories.set(cefr, data);
  return data;
}

export async function loadBuiltinStoryDetail(
  id: string,
  cefr: CefrLevel,
): Promise<StoryDetail | null> {
  const list = await loadStoriesByLevel(cefr);
  return list.find((s) => s.id === id) ?? null;
}

export interface CustomStoryRequest {
  apiKey: string;
  model?: string;
  cefr: CefrLevel;
  genre: StoryGenre;
  dialogueHeavy: boolean;
  topic: string;
}

export async function generateCustomStoryByok(
  req: CustomStoryRequest,
): Promise<StoryDetail> {
  const apiKey = req.apiKey.trim();
  if (!apiKey) {
    throw new Error('Add a Gemini API key in Settings first to generate custom stories.');
  }
  const model = req.model || 'gemini-3.5-flash-lite';
  const wordTarget =
    req.cefr === 'A1'
      ? '300-450'
      : req.cefr === 'A2'
        ? '480-600'
        : req.cefr === 'B1'
          ? '700-950'
          : '900-1250';

  const dialogueInstruction = req.dialogueHeavy
    ? 'Make the story strongly dialogue-driven (60-75% natural conversational lines with „...“ quotes) and rich in everyday idioms.'
    : 'Balance narration and natural dialogue suited to this CEFR level.';

  const prompt = [
    `Write a German learner story at CEFR level ${req.cefr} in genre "${req.genre}" about: "${req.topic.trim() || 'A memorable day in Germany'}".`,
    `Target length: ~${wordTarget} words across 3-6 paragraphs.`,
    dialogueInstruction,
    'Return ONLY strict JSON matching:',
    '{',
    '  "title": "German title",',
    '  "summaryEn": "2-sentence English summary",',
    '  "wordGlosses": { "lowercase_word": "short English gloss" },',
    '  "paragraphs": [ { "id": "p1", "sentences": ["Sentence 1.", "Sentence 2."], "en": "English paragraph translation." } ],',
    '  "keyVocab": [ { "german": "Kaffee", "article": "der", "english": "coffee" } ],',
    '  "idioms": [ { "phraseDe": "Stimmt so!", "meaningEn": "Keep the change!", "note": "Context" } ],',
    '  "quiz": [ { "id": "q1", "prompt": "German question?", "options": ["A", "B", "C"], "answer": "A", "explanation": "Short rationale." } ]',
    '}',
    'Provide at least 20 wordGlosses, 4 keyVocab items (null article if not a noun), 2 idioms, and 3 comprehension quiz questions.',
  ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini story generation failed (HTTP ${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!rawJson) {
    throw new Error('Gemini returned an empty response while creating your story.');
  }

  const parsed = JSON.parse(rawJson) as Partial<StoryDetail>;
  if (!Array.isArray(parsed.paragraphs) || parsed.paragraphs.length === 0) {
    throw new Error('Generated story was missing paragraphs.');
  }

  const paragraphs = parsed.paragraphs.map((p, idx) => ({
    id: p.id || `p${idx + 1}`,
    sentences: Array.isArray(p.sentences) ? p.sentences.filter(Boolean) : [],
    en: typeof p.en === 'string' ? p.en : undefined,
  }));

  const words = paragraphs.reduce(
    (sum, p) => sum + p.sentences.join(' ').trim().split(/\s+/).filter(Boolean).length,
    0,
  );
  const totalSentences = paragraphs.reduce((sum, p) => sum + p.sentences.length, 0);
  const dialogueSentences = paragraphs.reduce(
    (sum, p) =>
      sum + p.sentences.filter((s) => s.includes('„') || s.includes('"') || s.includes('»')).length,
    0,
  );

  const story: StoryDetail = {
    id: `ai-${req.cefr.toLowerCase()}-${Date.now().toString(36)}`,
    title: parsed.title?.trim() || `${req.topic} (${req.cefr})`,
    cefr: req.cefr,
    genre: req.genre,
    wordCount: words,
    readingMinutes: Math.max(1, Math.round(words / 140)),
    dialogueRatio: totalSentences > 0 ? Number((dialogueSentences / totalSentences).toFixed(2)) : 0.4,
    summaryEn: parsed.summaryEn?.trim() || `AI-generated ${req.cefr} ${req.genre} story.`,
    source: 'ai',
    createdAtUtc: new Date().toISOString(),
    wordGlosses: parsed.wordGlosses ?? {},
    paragraphs,
    keyVocab: Array.isArray(parsed.keyVocab) ? parsed.keyVocab : [],
    idioms: Array.isArray(parsed.idioms) ? parsed.idioms : [],
    quiz: Array.isArray(parsed.quiz) ? parsed.quiz : [],
  };

  await saveLocalStory(story);
  return story;
}

export async function fetchSmartParagraphGlosses(params: {
  apiKey: string;
  model?: string;
  sentences: string[];
}): Promise<Record<string, string>> {
  const apiKey = params.apiKey.trim();
  if (!apiKey) {
    throw new Error('Gemini API key required for Smart Gloss.');
  }
  const text = params.sentences.join(' ').trim();
  if (!text) return {};

  const model = params.model || 'gemini-3.5-flash-lite';
  const prompt = [
    'Give an accurate, context-aware 1-2 word English gloss for EVERY content word and preposition/verb form in this German paragraph.',
    'Keep each English gloss concise (1-2 words, e.g., "o\'clock", "corner", "fresh", "with", "goes"). Never echo the German word itself.',
    'Return ONLY strict JSON mapping lowercase German word (without punctuation) to short English gloss: {"word": "gloss"}',
    '',
    `Paragraph: ${text}`,
  ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });

  if (!response.ok) {
    throw new Error(`Smart Gloss HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
  const parsed = JSON.parse(rawJson) as Record<string, unknown>;
  const normalized: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (typeof v === 'string' && v.trim()) {
      normalized[k.trim().toLowerCase()] = v.trim();
    }
  }
  return normalized;
}

export async function translateEnglishParagraphToGerman(params: {
  apiKey: string;
  model?: string;
  englishParagraph: string;
  cefr: CefrLevel;
}): Promise<{ sentences: string[]; wordGlosses: Record<string, string> }> {
  const apiKey = params.apiKey.trim();
  if (!apiKey) {
    throw new Error('Add a Gemini API key in Settings to translate English books into German.');
  }
  const model = params.model || 'gemini-3.5-flash-lite';
  const prompt = [
    `Translate this English book paragraph into natural German suitable for CEFR level ${params.cefr}.`,
    'Split the German translation into individual sentences and include concise 1-2 word contextual English glosses for key words.',
    'Return ONLY strict JSON matching:',
    '{ "sentences": ["German sentence 1.", "German sentence 2."], "wordGlosses": { "lowercase_german": "short gloss" } }',
    '',
    `English: ${params.englishParagraph}`,
  ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });

  if (!response.ok) {
    throw new Error(`Translation failed (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const parsed = JSON.parse(rawJson) as {
    sentences?: unknown;
    wordGlosses?: Record<string, unknown>;
  };
  const sentences = Array.isArray(parsed.sentences)
    ? parsed.sentences.filter((s): s is string => typeof s === 'string' && Boolean(s.trim()))
    : [];
  if (sentences.length === 0) {
    throw new Error('Gemini returned empty German translation.');
  }
  const wordGlosses: Record<string, string> = {};
  if (parsed.wordGlosses && typeof parsed.wordGlosses === 'object') {
    for (const [k, v] of Object.entries(parsed.wordGlosses)) {
      if (typeof v === 'string' && v.trim()) {
        wordGlosses[k.trim().toLowerCase()] = v.trim();
      }
    }
  }
  return { sentences, wordGlosses };
}
