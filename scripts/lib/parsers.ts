import type {
  Article,
  CollectionId,
  Gender,
  QaIssue,
  QuizItem,
  TopicSet,
  VocabItem,
  VocabType,
} from '../../src/types/content.ts';
import { estimateVocabCefr } from './cefrTagger.ts';

export interface ParsedFrontmatter {
  meta: {
    id?: string;
    title?: string;
  };
  body: string;
}

export interface GenderInfo {
  article: Article;
  gender: Gender;
  isPlural: boolean;
  recognized: boolean;
}

const KNOWN_NON_GERMAN_ANOMALIES = new Set(['airy-fairy', 'goldy']);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseFrontmatter(raw: string): ParsedFrontmatter {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, body: normalized };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { meta: {}, body: normalized };
  }
  const fmBlock = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5);
  const meta: { id?: string; title?: string } = {};

  for (const line of fmBlock.split('\n')) {
    const idMatch = line.match(/^id:\s*(.+)$/);
    if (idMatch) {
      meta.id = idMatch[1].trim().replace(/^["']|["']$/g, '');
    }
    const titleMatch = line.match(/^title:\s*(.+)$/);
    if (titleMatch) {
      meta.title = titleMatch[1].trim().replace(/^["']|["']$/g, '');
    }
  }
  return { meta, body };
}

export function stripMarkdownEmphasis(text: string): string {
  return text
    .replace(/\u00a0/g, ' ')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeGenderTag(rawTag: string): GenderInfo {
  const cleaned = rawTag.toLowerCase().replace(/\./g, '').trim();
  const tokens = cleaned
    .split(/[\s,/]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const isPlural = tokens.some((t) => t === 'plural' || t === 'pl');

  let baseGender: Gender = 'unknown';
  let baseArticle: Article = null;

  for (const token of tokens) {
    if (token === 'male' || token === 'masculine' || token === 'masc' || token === 'm') {
      baseGender = 'masculine';
      baseArticle = 'der';
      break;
    }
    if (token === 'female' || token === 'feminine' || token === 'fem' || token === 'f') {
      baseGender = 'feminine';
      baseArticle = 'die';
      break;
    }
    if (token === 'neutral' || token === 'neuter' || token === 'neut' || token === 'n') {
      baseGender = 'neuter';
      baseArticle = 'das';
      break;
    }
  }

  if (isPlural) {
    return {
      article: 'die',
      gender: baseGender === 'unknown' ? 'plural' : baseGender,
      isPlural: true,
      recognized: true,
    };
  }

  if (baseGender !== 'unknown') {
    return {
      article: baseArticle,
      gender: baseGender,
      isPlural: false,
      recognized: true,
    };
  }

  return {
    article: null,
    gender: 'unknown',
    isPlural: false,
    recognized: false,
  };
}

export function parseNotes2File(
  raw: string,
  category: string,
  type: VocabType,
  sourcePath: string,
): { items: VocabItem[]; issues: QaIssue[] } {
  const { body } = parseFrontmatter(raw);
  const contentLines = body
    .split('\n')
    .map((ln) => ln.replace(/\u00a0/g, ' ').trim())
    .filter((ln) => ln.length > 0 && !ln.startsWith('#'));

  const items: VocabItem[] = [];
  const issues: QaIssue[] = [];

  if (contentLines.length % 3 !== 0) {
    issues.push({
      source: sourcePath,
      reason: `Expected line count divisible by 3, found ${contentLines.length} lines`,
      rawLine: contentLines[contentLines.length - 1] ?? '',
    });
  }

  const seenIds = new Map<string, number>();

  for (let i = 0; i + 2 < contentLines.length; i += 3) {
    const rawHeadword = contentLines[i];
    const rawExampleDe = contentLines[i + 1];
    const rawExampleEn = contentLines[i + 2];

    const cleanedHead = stripMarkdownEmphasis(rawHeadword);
    // Split on spaced hyphen/en-dash/em-dash; handle rare "word  -" spacing
    const splitMatch = cleanedHead.match(/^(.+?)\s*[-–—]\s+(.+)$/) ?? cleanedHead.match(/^(.+?)\s+[-–—]\s*(.+)$/);
    if (!splitMatch) {
      issues.push({
        source: sourcePath,
        reason: 'Missing German/English separator in headword line',
        rawLine: rawHeadword,
      });
      continue;
    }

    let germanPart = splitMatch[1].trim();
    const englishPart = splitMatch[2].trim();

    if (!germanPart || !englishPart) {
      issues.push({
        source: sourcePath,
        reason: 'Empty German or English segment',
        rawLine: rawHeadword,
      });
      continue;
    }

    const lowerGerman = germanPart.toLowerCase();
    if (KNOWN_NON_GERMAN_ANOMALIES.has(lowerGerman)) {
      issues.push({
        source: sourcePath,
        reason: `Skipped non-German or malformed headword "${germanPart}"`,
        rawLine: rawHeadword,
      });
      continue;
    }

    if (rawHeadword !== cleanedHead && /\*\*/.test(rawHeadword)) {
      issues.push({
        source: sourcePath,
        reason: 'Cleaned stray markdown bolding/whitespace in headword line',
        rawLine: rawHeadword,
      });
    }
    if (/[–—]/.test(rawHeadword)) {
      issues.push({
        source: sourcePath,
        reason: 'Normalized non-ASCII dash in headword line',
        rawLine: rawHeadword,
      });
    }

    // Extract parentheticals from German headword
    let article: Article = null;
    let gender: Gender = 'unknown';
    const tags: string[] = [category.toLowerCase()];

    const parenMatches = [...germanPart.matchAll(/\(([^)]+)\)/g)];
    for (const pm of parenMatches) {
      const info = normalizeGenderTag(pm[1]);
      if (info.recognized) {
        if (type === 'adjective') {
          issues.push({
            source: sourcePath,
            reason: `Unexpected gender tag "(${pm[1]})" on adjective entry; stripped`,
            rawLine: rawHeadword,
          });
        } else {
          article = info.article;
          gender = info.gender;
          if (info.isPlural) {
            tags.push('plural');
          }
        }
        germanPart = germanPart.replace(pm[0], '').replace(/\s+/g, ' ').trim();
      }
    }

    // Extract bolded target word from German example for cloze generation
    const boldMatches = [...rawExampleDe.matchAll(/\*\*(.+?)\*\*/g)].map((m) =>
      stripMarkdownEmphasis(m[1]),
    );
    const targetWord = boldMatches[0] || undefined;

    const exampleDe = stripMarkdownEmphasis(rawExampleDe);
    const exampleEn = stripMarkdownEmphasis(rawExampleEn);

    const baseSlug = `${slugify(category)}-${slugify(germanPart) || 'entry'}`;
    const count = (seenIds.get(baseSlug) ?? 0) + 1;
    seenIds.set(baseSlug, count);
    const id = count === 1 ? baseSlug : `${baseSlug}-${count}`;

    items.push({
      id,
      german: germanPart,
      article,
      gender,
      type,
      cefr: estimateVocabCefr(germanPart, type, category),
      english: englishPart,
      exampleDe,
      exampleEn,
      ...(targetWord ? { targetWord } : {}),
      category,
      tags,
      source: sourcePath,
    });
  }

  return { items, issues };
}

export function stripDeadHtmlLinks(markdown: string): {
  cleaned: string;
  strippedCount: number;
} {
  let strippedCount = 0;
  // Unwrap markdown links pointing to local .html or .html#anchor files
  const cleaned = markdown.replace(
    /\[([^\]]+)\]\((?!https?:\/\/)([^)]*?\.html(?:#[^)]*)?)\)/gi,
    (_full, label: string) => {
      strippedCount += 1;
      return label;
    },
  );
  return { cleaned, strippedCount };
}

export function cleanLessonMarkdown(
  rawBody: string,
  options: {
    collection: CollectionId;
    decorativeAssets: Set<string>;
    knownAssets: Set<string>;
  },
): {
  cleaned: string;
  strippedHtmlLinks: number;
  filteredIcons: number;
  keptImages: string[];
} {
  let text = rawBody.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');

  const { cleaned: afterHtml, strippedCount } = stripDeadHtmlLinks(text);
  text = afterHtml;

  let filteredIcons = 0;
  const keptImages: string[] = [];

  // Process markdown image tags
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_full, alt: string, imgPath: string) => {
    const filename = imgPath.split('/').pop()?.split('\\').pop()?.trim() ?? '';
    if (!filename.toLowerCase().endsWith('.webp')) {
      return _full;
    }

    if (options.decorativeAssets.has(filename)) {
      filteredIcons += 1;
      // Preserve a clean blank placeholder if it was the notes3 fill-in-the-blank underline icon
      if (filename === '8d0f0217-image.webp') {
        return ' _____ ';
      }
      return '';
    }

    if (options.knownAssets.has(filename)) {
      keptImages.push(filename);
      const safeAlt = alt && alt.toLowerCase() !== 'image' ? alt : 'Lesson illustration';
      return `![${safeAlt}](assets/${filename})`;
    }

    return '';
  });

  // Conservative cleanup for PDF-extracted note5 / note6 artifacts
  if (options.collection === 'note6') {
    // Rejoin obvious hyphenated German line breaks like "Treppen-\nabsatz"
    text = text.replace(/([A-Za-zÄÖÜäöüß])-\n([a-zäöüß])/g, '$1$2');
  }

  // Collapse runs of 3+ blank lines and clean trailing spaces
  text = text
    .split('\n')
    .map((ln) => ln.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    cleaned: text,
    strippedHtmlLinks: strippedCount,
    filteredIcons,
    keptImages,
  };
}

export function parseNote6FilenameMetadata(filename: string): {
  german: string;
  article: Article;
  gender: Gender;
  english: string;
} | null {
  const stem = filename.replace(/\.md$/i, '').trim();
  // Match unambiguous leading article pattern: "das Haus - house 58" or "die Küche 66 kitchen"
  const hyphenMatch = stem.match(/^(der|die|das)\s+(.+?)\s*-\s*(.+?)(?:\s+\d+)?$/i);
  if (hyphenMatch) {
    const art = hyphenMatch[1].toLowerCase() as 'der' | 'die' | 'das';
    const gender: Gender = art === 'der' ? 'masculine' : art === 'die' ? 'feminine' : 'neuter';
    return {
      article: art,
      gender,
      german: hyphenMatch[2].trim(),
      english: hyphenMatch[3].trim(),
    };
  }

  const numberedMatch = stem.match(/^(der|die|das)\s+(.+?)\s+\d+\s+([A-Za-z][A-Za-z\s,&/-]+)$/);
  if (numberedMatch) {
    const art = numberedMatch[1].toLowerCase() as 'der' | 'die' | 'das';
    const gender: Gender = art === 'der' ? 'masculine' : art === 'die' ? 'feminine' : 'neuter';
    return {
      article: art,
      gender,
      german: numberedMatch[2].trim(),
      english: numberedMatch[3].trim(),
    };
  }

  return null;
}

export function extractSummary(markdown: string, fallbackTitle: string): string {
  for (const rawLine of markdown.split('\n')) {
    const line = rawLine.trim();
    if (
      !line ||
      line.startsWith('#') ||
      line.startsWith('!') ||
      line.startsWith('|') ||
      line.startsWith('>')
    ) {
      continue;
    }
    const clean = stripMarkdownEmphasis(line);
    if (clean.length >= 20) {
      return clean.length > 150 ? `${clean.slice(0, 147).trimEnd()}...` : clean;
    }
  }
  return fallbackTitle;
}

export function parseNotes3AnswerKey(raw: string): Map<string, string> {
  const map = new Map<string, string>();
  const { body } = parseFrontmatter(raw);
  const regex = /\[(\d+)\]\([^)]*#(ch\d+qa\d+[a-z]?)\)\.\s*([^\n]+)/g;
  for (const match of body.matchAll(regex)) {
    const qid = match[2];
    const ans = stripMarkdownEmphasis(match[3]);
    if (ans) {
      map.set(qid, ans);
    }
  }
  return map;
}

export function extractNotes3ClozeDrills(
  rawUnit: string,
  answerKey: Map<string, string>,
  sourceRef: string,
  title: string,
): QuizItem[] {
  const { body } = parseFrontmatter(rawUnit);
  const drills: QuizItem[] = [];
  const regex = /\[(\d+)\]\([^)]*#(ch\d+qa\d+)a?\)\.\s*([^\n]+)/g;

  for (const match of body.matchAll(regex)) {
    const qid = match[2];
    const rawPrompt = stripMarkdownEmphasis(match[3]);
    const answerSentence = answerKey.get(qid) ?? answerKey.get(`${qid}a`);
    if (!answerSentence) continue;

    // Look for fill-in-the-blank verb/word cue in parentheses: "Das Mädchen (heißen) Marie Wendt."
    const cueMatch = rawPrompt.match(/^(.*?)\s*\(([^)]+)\)\s*(.*)$/);
    if (!cueMatch) continue;

    const prefix = cueMatch[1].trim();
    const cue = cueMatch[2].trim();
    const suffix = cueMatch[3].trim();

    if (!prefix || !cue || cue.includes(' ')) continue;

    const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedSuffix = suffix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const diffRegex = new RegExp(`^${escapedPrefix}\\s+([^\\s]+)\\s*${escapedSuffix}$`);
    const diffMatch = answerSentence.match(diffRegex);

    let filledWord = '';
    if (diffMatch) {
      filledWord = diffMatch[1].replace(/[.,!?;:]+$/, '');
    } else if (
      !/\s/.test(answerSentence) &&
      !/^[—-]+$/.test(answerSentence) &&
      answerSentence.length >= 2
    ) {
      filledWord = answerSentence.replace(/[.,!?;:]+$/, '');
    }

    if (!filledWord || filledWord.length < 2) continue;

    const promptText = suffix
      ? `${prefix} _____ (${cue}) ${suffix}`
      : `${prefix} _____ (${cue})`;
    const fullResolved = suffix
      ? `${prefix} ${filledWord} ${suffix}`
      : `${prefix} ${filledWord}`;

    drills.push({
      id: `n3-${qid}`,
      type: 'cloze',
      cefr: /sub|passiv|part3/i.test(sourceRef) ? 'B2' : 'A2',
      prompt: promptText,
      hint: `Base form: ${cue}`,
      answer: filledWord,
      explanation: `${title}: "${fullResolved}"`,
      sourceRef,
      category: 'Grammar Drill',
    });
  }

  return drills;
}

const NOTE6_SECTION_TO_TOPIC: Record<string, string> = {
  HOME: 'House',
  FOOD: 'Food',
  'EATING OUT': 'Food',
  SHOPPING: 'Shopping',
  SPORTS: 'Sports',
  WORK: 'Professions',
  STUDY: 'Science',
  SCIENCE: 'Science',
  REFERENCE: 'Numbers',
  TRANSPORTATION: 'Transport',
  HEALTH: 'Health',
  PEOPLE: 'People',
  APPEARANCE: 'People',
  SERVICES: 'Services',
  LEISURE: 'Leisure',
  ENVIRONMENT: 'Environment',
};

export function resolveNote6TopicName(filename: string, rawBody: string): string | null {
  if (/register/i.test(filename) || /wörterbuch/i.test(filename)) {
    return null;
  }
  const lower = filename.toLowerCase();
  if (/(zahlen|zeit|kalender|maße|uhrzeit|numbers|time|calendar)/.test(lower)) return 'Numbers';
  if (/(chemie|physik|biologie|wissenschaft|astronomie|mathematik|geometrie|science|space)/.test(lower)) {
    return 'Science';
  }
  if (/(beruf|arbeit|büro|job|office|business)/.test(lower)) return 'Professions';
  if (/(sport|fitness|schwimmen|fußball|tennis|golf|skifahren)/.test(lower)) return 'Sports';

  const lines = rawBody.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const banner = line.match(/^[A-ZÄÖÜß\s,-]+•\s*([A-Z\s,-]+)$/);
    if (banner) {
      const mapped = NOTE6_SECTION_TO_TOPIC[banner[1].trim()];
      if (mapped) return mapped;
    }
  }

  if (/haus|home|wohnung|küche|zimmer/.test(lower)) return 'House';
  if (/essen|nahrungsmittel|food|gemüse|obst|fleisch|fisch|kuchen|frühstück|café/.test(lower)) {
    return 'Food';
  }
  if (/einkauf|shopping|geschäft|supermarkt/.test(lower)) return 'Shopping';
  if (/lernen|study|schule|universität/.test(lower)) return 'Science';
  if (/verkehr|transport|auto|flugzeug|zug|fahrrad|schiff/.test(lower)) return 'Transport';
  if (/gesundheit|health|arzt|krankenhaus|zahn/.test(lower)) return 'Health';
  if (/menschen|people|familie|körper|gesicht|erscheinung/.test(lower)) return 'People';
  if (/dienstleistungen|services|bank|post|hotel/.test(lower)) return 'Services';
  if (/freizeit|leisure|musik|theater|kino|urlaub/.test(lower)) return 'Leisure';
  if (/umwelt|environment|tier|pflanze|wetter|natur/.test(lower)) return 'Environment';
  if (/information|reference|farbe|form/.test(lower)) return 'Numbers';

  return 'House';
}

/**
 * Parses a single `note6` visual dictionary markdown sheet into clean thematic
 * vocabulary entries and a TopicSet summary, skipping noisy multi-column blocks.
 */
export function parseNote6Sheet(
  filename: string,
  rawBody: string,
  sourcePath: string,
): { topicSet: TopicSet; entries: VocabItem[] } | null {
  const topic = resolveNote6TopicName(filename, rawBody);
  if (!topic) return null;

  const lines = rawBody.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const subtopics: string[] = [];
  const entries: VocabItem[] = [];
  const seenWords = new Set<string>();

  const pushEntry = (
    article: Article,
    germanRaw: string,
    englishRaw: string,
  ) => {
    const german = germanRaw.replace(/\s+/g, ' ').trim();
    const english = englishRaw.replace(/\s+\d+$/, '').replace(/\s+/g, ' ').trim();
    if (!german || !english || english.length < 2) return;
    if (/\b(der|die|das|und)\b/i.test(english)) return;

    const dedupeKey = `${article ?? ''}|${german.toLowerCase()}`;
    if (seenWords.has(dedupeKey)) return;
    seenWords.add(dedupeKey);

    const gender: Gender =
      article === 'der'
        ? 'masculine'
        : article === 'die'
          ? 'feminine'
          : article === 'das'
            ? 'neuter'
            : 'unknown';

    const id = `topic-${slugify(topic)}-${slugify(german)}`;
    entries.push({
      id,
      german,
      article,
      gender,
      type: 'noun',
      cefr: estimateVocabCefr(german, 'noun', topic),
      english,
      exampleDe: article ? `${article} ${german}` : german,
      exampleEn: `${english} (${topic})`,
      category: 'topic',
      tags: [topic, 'note6', 'topic'],
      source: sourcePath,
    });
  };

  // 1. Extract sheet title metadata cleanly
  const filenameMeta = parseNote6FilenameMetadata(filename);
  const titleDe = filenameMeta
    ? `${filenameMeta.article ? `${filenameMeta.article} ` : ''}${filenameMeta.german}`
    : filename.replace(/\.md$/i, '').replace(/\s+\d+.*$/, '').trim();
  const titleEn = filenameMeta?.english ?? topic;
  const sheetArticle: Article = filenameMeta?.article ?? null;

  if (filenameMeta) {
    pushEntry(filenameMeta.article, filenameMeta.german, filenameMeta.english);
  }

  // 2. Extract unambiguous inline bilingual pairs (`article Noun | gloss` or `article Noun • gloss`)
  for (const line of lines) {
    if (/deutsch\s*•\s*english|vokabular\s*•\s*vocabulary|^[A-ZÄÖÜß\s,-]+•/i.test(line)) {
      continue;
    }

    const subMatch = line.match(/^((?:der|die|das)\s+[A-ZÄÖÜa-zäöüß-]+(?:\s+\d+)?)\s*•\s*([a-z][a-z\s,'/-]{1,36})$/i);
    if (subMatch) {
      const cleanDe = subMatch[1].replace(/\s+\d+$/, '').trim();
      if (!subtopics.includes(cleanDe) && subtopics.length < 8) {
        subtopics.push(cleanDe);
      }
    }

    const pairRegex =
      /(?:^|\s)((?:der|die|das)\s+[A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+(?:\s+[a-zäöüß-]+){0,2}?)(?:\s+\d+)?\s*[|•]\s*([a-z][a-z\s,'/-]{1,36}?)(?=\s+(?:der|die|das)\s+|\s*•?\s*$)/g;

    for (const match of line.matchAll(pairRegex)) {
      const deParts = match[1].trim().match(/^(der|die|das)\s+(.+)$/i);
      if (!deParts) continue;
      const art = deParts[1].toLowerCase() as 'der' | 'die' | 'das';
      pushEntry(art, deParts[2], match[2]);
    }
  }

  const topicSet: TopicSet = {
    id: `topic-${slugify(topic)}-${slugify(filename.replace(/\.md$/i, ''))}`,
    topic,
    titleDe,
    titleEn,
    article: sheetArticle,
    cefr: estimateVocabCefr(titleDe, 'noun', topic),
    subtopics,
    vocabIds: entries.map((e) => e.id),
  };

  return { topicSet, entries };
}
