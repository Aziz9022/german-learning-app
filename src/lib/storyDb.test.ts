import { strToU8, zipSync } from 'fflate';
import { beforeEach, describe, expect, it } from 'vitest';
import type { StoryDetail } from '../types/stories';
import {
  deleteLocalStory,
  getAllLocalStories,
  getAllStoryProgress,
  getStoryAiGlosses,
  saveLocalStory,
  saveParagraphAiGlosses,
  saveStoryProgress,
} from './storyDb';
import { extractEpubFromBytes, parseImportedStoryFile } from './storyImporter';

function makeMockIndexedDb() {
  const stores: Record<string, Map<string, unknown>> = {
    stories: new Map(),
    readingProgress: new Map(),
    paragraphGlosses: new Map(),
  };

  const makeStore = (name: string) => ({
    put: (value: Record<string, unknown>) => {
      const key = (value.id ?? value.storyId ?? value.key) as string;
      stores[name].set(key, value);
    },
    delete: (key: string) => {
      stores[name].delete(key);
    },
    getAll: () => {
      const req = {
        result: [...stores[name].values()],
        onsuccess: null as null | (() => void),
        onerror: null as null | (() => void),
      };
      queueMicrotask(() => req.onsuccess?.());
      return req;
    },
  });

  return {
    open: () => {
      const db = {
        objectStoreNames: {
          contains: (n: string) => Boolean(stores[n]),
        },
        createObjectStore: (n: string) => {
          stores[n] = new Map();
        },
        transaction: (storeName: string) => {
          const tx = {
            objectStore: () => makeStore(storeName),
            oncomplete: null as null | (() => void),
            onerror: null as null | (() => void),
          };
          queueMicrotask(() => tx.oncomplete?.());
          return tx;
        },
        close: () => undefined,
      };
      const openReq = {
        result: db,
        onupgradeneeded: null as null | (() => void),
        onsuccess: null as null | (() => void),
        onerror: null as null | (() => void),
      };
      queueMicrotask(() => {
        openReq.onupgradeneeded?.();
        openReq.onsuccess?.();
      });
      return openReq;
    },
  };
}

describe('storyDb persistence & local EPUB/TXT importers', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists local stories and reading progress cleanly via IndexedDB', async () => {
    const origIdb = globalThis.indexedDB;
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      value: makeMockIndexedDb(),
    });

    try {
      const story: StoryDetail = {
        id: 'upload-1',
        title: 'Mein deutsches Buch',
        cefr: 'B1',
        genre: 'Travel & City',
        wordCount: 12,
        readingMinutes: 1,
        dialogueRatio: 0.5,
        summaryEn: 'Local upload test',
        source: 'upload',
        createdAtUtc: '2026-12-30T10:00:00.000Z',
        paragraphs: [{ id: 'p1', sentences: ['Hallo Welt.', 'Wie geht es dir?'] }],
        keyVocab: [],
        idioms: [],
        quiz: [],
      };

      await saveLocalStory(story);
      const loaded = await getAllLocalStories();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].title).toBe('Mein deutsches Buch');

      await saveStoryProgress({
        storyId: 'upload-1',
        completedParagraphIds: ['p1'],
        lastParagraphIndex: 0,
        completed: true,
        updatedAtUtc: '2026-12-30T10:05:00.000Z',
      });
      const progMap = await getAllStoryProgress();
      expect(progMap['upload-1']?.completed).toBe(true);

      await saveParagraphAiGlosses('upload-1', 'p1', { welt: 'world' });
      const cachedGlosses = await getStoryAiGlosses('upload-1');
      expect(cachedGlosses.p1).toEqual({ welt: 'world' });

      await deleteLocalStory('upload-1');
      expect(await getAllLocalStories()).toHaveLength(0);
    } finally {
      Object.defineProperty(globalThis, 'indexedDB', {
        configurable: true,
        value: origIdb,
      });
    }
  });

  it('parses local .txt and .epub files into StoryDetail with chapters', async () => {
    const txtFile = {
      name: 'kurzgeschichte.txt',
      text: async () => 'Guten Tag! Ich heiße Max.\n\nHeute scheint die Sonne in München.',
    } as unknown as File;

    const parsedTxt = await parseImportedStoryFile(txtFile);
    expect(parsedTxt.title).toBe('kurzgeschichte');
    expect(parsedTxt.source).toBe('upload');
    expect(parsedTxt.paragraphs).toHaveLength(2);
    expect(parsedTxt.paragraphs[0].sentences).toEqual(['Guten Tag!', 'Ich heiße Max.']);

    const epubZip = zipSync({
      'META-INF/container.xml': strToU8(
        `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
      ),
      'OEBPS/content.opf': strToU8(
        `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Berliner Morgen</dc:title></metadata><manifest><item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="ch2.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>`,
      ),
      'OEBPS/ch1.xhtml': strToU8(
        `<html><body><h1>Kapitel 1</h1><p>Es war früh am Morgen. Der Zug fuhr ab.</p></body></html>`,
      ),
      'OEBPS/ch2.xhtml': strToU8(
        `<html><body><h1>Kapitel 2</h1><p>In Berlin schien die Sonne.</p></body></html>`,
      ),
    });

    const parsedEpub = extractEpubFromBytes(epubZip, 'fallback.epub');
    expect(parsedEpub.title).toBe('Berliner Morgen');
    expect(parsedEpub.chapters?.map((c) => c.title)).toEqual(['Kapitel 1', 'Kapitel 2']);
    expect(parsedEpub.paragraphs).toHaveLength(2);

    const enTxtFile = {
      name: 'english-story.txt',
      text: async () => 'Hello world! This is an English paragraph.',
    } as unknown as File;
    const parsedEn = await parseImportedStoryFile(enTxtFile, {
      sourceLanguage: 'en',
      cefr: 'A2',
    });
    expect(parsedEn.sourceLanguage).toBe('en');
    expect(parsedEn.cefr).toBe('A2');
    expect(parsedEn.paragraphs[0].sentences).toEqual([]);
    expect(parsedEn.paragraphs[0].en).toBe('Hello world! This is an English paragraph.');
    expect(parsedEn.paragraphs[0].translatedDe).toBe(false);
  });
});
