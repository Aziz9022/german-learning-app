import type { StoryDetail, StoryReadingProgress } from '../types/stories';

export const STORY_DB_NAME = 'de_stories_db_v1';
const DB_VERSION = 2;
const STORE_STORIES = 'stories';
const STORE_PROGRESS = 'readingProgress';
const STORE_GLOSSES = 'paragraphGlosses';

const LS_FALLBACK_STORIES = 'de_stories_fallback_v1';
const LS_FALLBACK_PROGRESS = 'de_stories_progress_fallback_v1';
const LS_FALLBACK_GLOSSES = 'de_stories_glosses_fallback_v1';

interface CachedParagraphGlossEntry {
  key: string;
  storyId: string;
  paragraphId: string;
  glosses: Record<string, string>;
  updatedAtUtc: string;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openStoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(STORY_DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STORIES)) {
        db.createObjectStore(STORE_STORIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PROGRESS)) {
        db.createObjectStore(STORE_PROGRESS, { keyPath: 'storyId' });
      }
      if (!db.objectStoreNames.contains(STORE_GLOSSES)) {
        db.createObjectStore(STORE_GLOSSES, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open story database'));
  });
}

function readLocalFallback<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalFallback<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

export async function saveLocalStory(story: StoryDetail): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readLocalFallback<StoryDetail>(LS_FALLBACK_STORIES).filter(
      (s) => s.id !== story.id,
    );
    writeLocalFallback(LS_FALLBACK_STORIES, [story, ...current]);
    return;
  }

  const db = await openStoryDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STORIES, 'readwrite');
      tx.objectStore(STORE_STORIES).put(story);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save story'));
    });
  } finally {
    db.close();
  }
}

export async function getAllLocalStories(): Promise<StoryDetail[]> {
  if (!hasIndexedDb()) {
    return readLocalFallback<StoryDetail>(LS_FALLBACK_STORIES);
  }

  const db = await openStoryDb();
  try {
    return await new Promise<StoryDetail[]>((resolve, reject) => {
      const tx = db.transaction(STORE_STORIES, 'readonly');
      const req = tx.objectStore(STORE_STORIES).getAll();
      req.onsuccess = () => {
        const list = (req.result as StoryDetail[]) ?? [];
        list.sort((a, b) => (b.createdAtUtc ?? '').localeCompare(a.createdAtUtc ?? ''));
        resolve(list);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to load local stories'));
    });
  } finally {
    db.close();
  }
}

export async function deleteLocalStory(storyId: string): Promise<void> {
  if (!hasIndexedDb()) {
    const next = readLocalFallback<StoryDetail>(LS_FALLBACK_STORIES).filter((s) => s.id !== storyId);
    writeLocalFallback(LS_FALLBACK_STORIES, next);
    return;
  }

  const db = await openStoryDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STORIES, 'readwrite');
      tx.objectStore(STORE_STORIES).delete(storyId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete story'));
    });
  } finally {
    db.close();
  }
}

export async function saveStoryProgress(progress: StoryReadingProgress): Promise<void> {
  if (!hasIndexedDb()) {
    const current = readLocalFallback<StoryReadingProgress>(LS_FALLBACK_PROGRESS).filter(
      (p) => p.storyId !== progress.storyId,
    );
    writeLocalFallback(LS_FALLBACK_PROGRESS, [progress, ...current]);
    return;
  }

  const db = await openStoryDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROGRESS, 'readwrite');
      tx.objectStore(STORE_PROGRESS).put(progress);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save reading progress'));
    });
  } finally {
    db.close();
  }
}

export async function getAllStoryProgress(): Promise<Record<string, StoryReadingProgress>> {
  const list = !hasIndexedDb()
    ? readLocalFallback<StoryReadingProgress>(LS_FALLBACK_PROGRESS)
    : await (async () => {
        const db = await openStoryDb();
        try {
          return await new Promise<StoryReadingProgress[]>((resolve, reject) => {
            const tx = db.transaction(STORE_PROGRESS, 'readonly');
            const req = tx.objectStore(STORE_PROGRESS).getAll();
            req.onsuccess = () => resolve((req.result as StoryReadingProgress[]) ?? []);
            req.onerror = () => reject(req.error ?? new Error('Failed to load story progress'));
          });
        } finally {
          db.close();
        }
      })();

  const map: Record<string, StoryReadingProgress> = {};
  for (const entry of list) {
    map[entry.storyId] = entry;
  }
  return map;
}

export async function saveParagraphAiGlosses(
  storyId: string,
  paragraphId: string,
  glosses: Record<string, string>,
): Promise<void> {
  const entry: CachedParagraphGlossEntry = {
    key: `${storyId}::${paragraphId}`,
    storyId,
    paragraphId,
    glosses,
    updatedAtUtc: new Date().toISOString(),
  };

  if (!hasIndexedDb()) {
    const current = readLocalFallback<CachedParagraphGlossEntry>(LS_FALLBACK_GLOSSES).filter(
      (e) => e.key !== entry.key,
    );
    writeLocalFallback(LS_FALLBACK_GLOSSES, [entry, ...current]);
    return;
  }

  const db = await openStoryDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GLOSSES, 'readwrite');
      tx.objectStore(STORE_GLOSSES).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to cache paragraph glosses'));
    });
  } finally {
    db.close();
  }
}

export async function getStoryAiGlosses(
  storyId: string,
): Promise<Record<string, Record<string, string>>> {
  const list = !hasIndexedDb()
    ? readLocalFallback<CachedParagraphGlossEntry>(LS_FALLBACK_GLOSSES)
    : await (async () => {
        const db = await openStoryDb();
        try {
          if (!db.objectStoreNames.contains(STORE_GLOSSES)) return [];
          return await new Promise<CachedParagraphGlossEntry[]>((resolve, reject) => {
            const tx = db.transaction(STORE_GLOSSES, 'readonly');
            const req = tx.objectStore(STORE_GLOSSES).getAll();
            req.onsuccess = () => resolve((req.result as CachedParagraphGlossEntry[]) ?? []);
            req.onerror = () => reject(req.error ?? new Error('Failed to load cached glosses'));
          });
        } finally {
          db.close();
        }
      })();

  const result: Record<string, Record<string, string>> = {};
  for (const entry of list) {
    if (entry.storyId === storyId) {
      result[entry.paragraphId] = entry.glosses;
    }
  }
  return result;
}
