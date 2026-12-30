import { strFromU8, unzipSync } from 'fflate';
import type { CefrLevel } from '../types/content';
import type {
  StoryChapterMarker,
  StoryDetail,
  StoryGenre,
  StoryParagraph,
} from '../types/stories';

export class ScannedPdfError extends Error {
  constructor() {
    super(
      'This PDF appears to contain scanned images with no extractable text. Try a text-based PDF, EPUB, or TXT file.',
    );
    this.name = 'ScannedPdfError';
  }
}

export function splitGermanTextIntoSentences(paragraph: string): string[] {
  const normalized = paragraph.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  // Split at sentence-ending punctuation followed by whitespace (avoiding common abbreviations/numbers)
  const rawParts = normalized.split(/(?<=[.!?»"“])\s+(?=[A-ZÄÖÜ„"»0-9—-])/);
  const sentences: string[] = [];
  for (const part of rawParts) {
    const clean = part.trim();
    if (clean) sentences.push(clean);
  }
  return sentences.length > 0 ? sentences : [normalized];
}

export function normalizeTextToParagraphs(rawText: string): string[] {
  const unified = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!unified) return [];

  const blocks = unified
    .split(/\n{2,}/)
    .map((b) => b.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((b) => b.length > 0);

  if (blocks.length > 1) return blocks;

  // Single long block (e.g. single-line TXT): chunk into readable ~4-sentence paragraphs
  const sentences = splitGermanTextIntoSentences(blocks[0] ?? unified);
  const grouped: string[] = [];
  for (let i = 0; i < sentences.length; i += 4) {
    grouped.push(sentences.slice(i, i + 4).join(' '));
  }
  return grouped;
}

export function buildImportedStoryDetail(params: {
  title: string;
  paragraphTexts: string[];
  cefr?: CefrLevel;
  genre?: StoryGenre;
  sourceLanguage?: 'de' | 'en';
  chapters?: StoryChapterMarker[];
  summaryEn?: string;
}): StoryDetail {
  const sourceLanguage = params.sourceLanguage ?? 'de';
  const paragraphs: StoryParagraph[] = [];
  let wordCount = 0;
  let totalSentences = 0;
  let dialogueSentences = 0;

  params.paragraphTexts.forEach((raw, idx) => {
    const cleanText = raw.replace(/\s+/g, ' ').trim();
    if (!cleanText) return;

    if (sourceLanguage === 'en') {
      wordCount += cleanText.split(/\s+/).filter(Boolean).length;
      paragraphs.push({
        id: `p${idx + 1}`,
        sentences: [],
        en: cleanText,
        translatedDe: false,
      });
      return;
    }

    const sentences = splitGermanTextIntoSentences(cleanText);
    if (sentences.length === 0) return;
    for (const s of sentences) {
      totalSentences += 1;
      wordCount += s.split(/\s+/).filter(Boolean).length;
      if (s.includes('„') || s.includes('"') || s.includes('»') || s.startsWith('—')) {
        dialogueSentences += 1;
      }
    }
    paragraphs.push({
      id: `p${idx + 1}`,
      sentences,
    });
  });

  if (paragraphs.length === 0) {
    throw new Error('No readable text paragraphs found in the selected file.');
  }

  return {
    id: `upload-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: params.title.trim() || 'Imported Book',
    cefr: params.cefr ?? 'B1',
    genre: params.genre ?? 'Everyday & Slice of Life',
    wordCount,
    readingMinutes: Math.max(1, Math.round(wordCount / 140)),
    dialogueRatio:
      totalSentences > 0 ? Number((dialogueSentences / totalSentences).toFixed(2)) : 0,
    summaryEn:
      params.summaryEn ??
      (sourceLanguage === 'en'
        ? `English book imported locally (${paragraphs.length} paragraphs) — translates on-demand to ${params.cefr ?? 'B1'} German.`
        : `Imported locally (${paragraphs.length} paragraphs, ${wordCount.toLocaleString()} words). Stored strictly in your browser.`),
    source: 'upload',
    sourceLanguage,
    createdAtUtc: new Date().toISOString(),
    paragraphs,
    keyVocab: [],
    idioms: [],
    quiz: [],
    chapters: params.chapters,
  };
}

function resolveZipPath(baseDir: string, relPath: string): string {
  const cleaned = decodeURIComponent(relPath).split('#')[0] ?? relPath;
  const combined = baseDir ? `${baseDir}/${cleaned}` : cleaned;
  const segments: string[] = [];
  for (const part of combined.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') segments.pop();
    else segments.push(part);
  }
  return segments.join('/');
}

export function extractEpubFromBytes(
  bytes: Uint8Array,
  fallbackTitle: string,
  options?: { sourceLanguage?: 'de' | 'en'; cefr?: CefrLevel },
): StoryDetail {
  const archive = unzipSync(bytes);
  const parser = new DOMParser();

  let title = fallbackTitle.replace(/\.epub$/i, '');
  let chapterPaths: string[] = [];

  const containerKey = Object.keys(archive).find(
    (k) => k.toLowerCase() === 'meta-inf/container.xml',
  );
  if (containerKey) {
    const containerXml = strFromU8(archive[containerKey]);
    const containerDoc = parser.parseFromString(containerXml, 'application/xml');
    const rootfile = containerDoc.querySelector('rootfile')?.getAttribute('full-path');

    if (rootfile && archive[rootfile]) {
      const opfDir = rootfile.includes('/') ? rootfile.slice(0, rootfile.lastIndexOf('/')) : '';
      const opfDoc = parser.parseFromString(strFromU8(archive[rootfile]), 'application/xml');

      const dcTitle =
        opfDoc.querySelector('title')?.textContent?.trim() ||
        opfDoc.getElementsByTagName('dc:title')[0]?.textContent?.trim();
      if (dcTitle) title = dcTitle;

      const manifest = new Map<string, { href: string; mediaType: string }>();
      for (const item of Array.from(opfDoc.querySelectorAll('manifest > item'))) {
        const id = item.getAttribute('id');
        const href = item.getAttribute('href');
        const mediaType = item.getAttribute('media-type') ?? '';
        if (id && href) manifest.set(id, { href, mediaType });
      }

      const spineRefs = Array.from(opfDoc.querySelectorAll('spine > itemref'));
      for (const ref of spineRefs) {
        const idref = ref.getAttribute('idref');
        const entry = idref ? manifest.get(idref) : undefined;
        if (entry && /(html|xhtml)/i.test(entry.mediaType || entry.href)) {
          const resolved = resolveZipPath(opfDir, entry.href);
          if (archive[resolved]) chapterPaths.push(resolved);
        }
      }
    }
  }

  if (chapterPaths.length === 0) {
    chapterPaths = Object.keys(archive)
      .filter((k) => /\.(xhtml|html|htm)$/i.test(k) && !k.toLowerCase().includes('nav'))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  }

  const allParagraphs: string[] = [];
  const chapters: StoryChapterMarker[] = [];

  for (let cIdx = 0; cIdx < chapterPaths.length; cIdx++) {
    const chPath = chapterPaths[cIdx];
    const html = strFromU8(archive[chPath]);
    const doc = parser.parseFromString(html, 'text/html');
    const heading =
      doc.querySelector('h1, h2, h3, title')?.textContent?.replace(/\s+/g, ' ').trim() ||
      `Chapter ${chapters.length + 1}`;

    const blockNodes = Array.from(doc.querySelectorAll('p, blockquote, li'));
    const chParagraphs = blockNodes
      .map((n) => n.textContent?.replace(/\s+/g, ' ').trim() ?? '')
      .filter((t) => t.length > 0);

    if (chParagraphs.length === 0 && doc.body?.textContent) {
      chParagraphs.push(...normalizeTextToParagraphs(doc.body.textContent));
    }

    if (chParagraphs.length > 0) {
      chapters.push({
        id: `ch-${cIdx + 1}`,
        title: heading.slice(0, 80),
        paragraphStartIndex: allParagraphs.length,
      });
      allParagraphs.push(...chParagraphs);
    }
  }

  return buildImportedStoryDetail({
    title,
    paragraphTexts: allParagraphs,
    cefr: options?.cefr,
    sourceLanguage: options?.sourceLanguage,
    chapters: chapters.length > 1 ? chapters : undefined,
  });
}

async function extractPdfFromBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  options?: { sourceLanguage?: 'de' | 'en'; cefr?: CefrLevel },
): Promise<StoryDetail> {
  // Use pre-minified build so the lazy PDF importer chunk stays under Vite's 500 kB threshold
  const pdfjs = (await import(
    // @ts-expect-error pdfjs-dist ships declaration types for build/pdf.mjs rather than build/pdf.min.mjs
    'pdfjs-dist/build/pdf.min.mjs'
  )) as typeof import('pdfjs-dist');
  const { default: workerSrc } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const allParagraphs: string[] = [];
  const chapters: StoryChapterMarker[] = [];
  let totalChars = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';

    for (const rawItem of content.items) {
      const item = rawItem as { str?: string; hasEOL?: boolean };
      const text = item.str ?? '';
      currentLine += text;
      if (item.hasEOL) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = '';
      } else if (text && !text.endsWith(' ')) {
        currentLine += ' ';
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    const pageText = lines.join('\n');
    totalChars += pageText.replace(/\s+/g, '').length;
    const pageParagraphs = normalizeTextToParagraphs(pageText);

    if (pageParagraphs.length > 0) {
      chapters.push({
        id: `page-${pageNum}`,
        title: `Page ${pageNum}`,
        paragraphStartIndex: allParagraphs.length,
      });
      allParagraphs.push(...pageParagraphs);
    }
  }

  if (totalChars < 40 || allParagraphs.length === 0) {
    throw new ScannedPdfError();
  }

  return buildImportedStoryDetail({
    title: fileName.replace(/\.pdf$/i, ''),
    paragraphTexts: allParagraphs,
    cefr: options?.cefr,
    sourceLanguage: options?.sourceLanguage,
    chapters: chapters.length > 1 ? chapters : undefined,
  });
}

export async function parseImportedStoryFile(
  file: File,
  options?: { sourceLanguage?: 'de' | 'en'; cefr?: CefrLevel },
): Promise<StoryDetail> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.txt')) {
    const text = await file.text();
    const paragraphs = normalizeTextToParagraphs(text);
    return buildImportedStoryDetail({
      title: file.name.replace(/\.txt$/i, ''),
      paragraphTexts: paragraphs,
      cefr: options?.cefr,
      sourceLanguage: options?.sourceLanguage,
    });
  }

  if (lowerName.endsWith('.epub')) {
    const buf = await file.arrayBuffer();
    return extractEpubFromBytes(new Uint8Array(buf), file.name, options);
  }

  if (lowerName.endsWith('.pdf')) {
    const buf = await file.arrayBuffer();
    return extractPdfFromBuffer(buf, file.name, options);
  }

  throw new Error('Unsupported file format. Please choose an .epub, .pdf, or .txt file.');
}
