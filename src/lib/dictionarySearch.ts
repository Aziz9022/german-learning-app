import type { Article, CefrLevel, LessonSummary, VocabItem, VocabType } from '../types/content';

export type DictionaryTypeFilter = 'all' | VocabType;
export type DictionaryArticleFilter = 'all' | Exclude<Article, null>;

export interface DictionaryFilters {
  query: string;
  type: DictionaryTypeFilter;
  article: DictionaryArticleFilter;
  cefr?: 'all' | CefrLevel;
}

export interface ExternalDictionaryLink {
  label: string;
  url: string;
}

export function buildExternalDictionaryLinks(term: string): ExternalDictionaryLink[] {
  const clean = term.trim() || 'Deutsch';
  const encoded = encodeURIComponent(clean);
  return [
    { label: 'Wiktionary', url: `https://de.wiktionary.org/wiki/${encoded}` },
    { label: 'DWDS', url: `https://www.dwds.de/wb/${encoded}` },
    { label: 'Linguee', url: `https://www.linguee.de/deutsch-englisch/search?query=${encoded}` },
    {
      label: 'Google Translate',
      url: `https://translate.google.com/?sl=de&tl=en&text=${encoded}`,
    },
  ];
}

export function filterAndRankVocab(
  items: VocabItem[],
  filters: DictionaryFilters,
): VocabItem[] {
  const q = filters.query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (filters.type !== 'all' && item.type !== filters.type) {
      return false;
    }
    if (filters.article !== 'all' && item.article !== filters.article) {
      return false;
    }
    if (filters.cefr && filters.cefr !== 'all' && item.cefr !== filters.cefr) {
      return false;
    }
    if (!q) return true;

    const fullDe = item.article ? `${item.article} ${item.german}`.toLowerCase() : item.german.toLowerCase();
    return (
      item.german.toLowerCase().includes(q) ||
      fullDe.includes(q) ||
      item.english.toLowerCase().includes(q) ||
      item.exampleDe.toLowerCase().includes(q) ||
      item.exampleEn.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  if (!q) return filtered;

  const scoreItem = (item: VocabItem): number => {
    const de = item.german.toLowerCase();
    const en = item.english.toLowerCase();
    if (de === q || en === q) return 0;
    if (de.startsWith(q) || en.startsWith(q)) return 1;
    if (de.includes(q) || en.includes(q)) return 2;
    return 3;
  };

  return [...filtered].sort((a, b) => scoreItem(a) - scoreItem(b));
}

export function searchNote6Topics(lessons: LessonSummary[], query: string): LessonSummary[] {
  const q = query.trim().toLowerCase();
  const note6 = lessons.filter((l) => l.collection === 'note6');
  if (!q) return [];
  return note6
    .filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q),
    )
    .slice(0, 6);
}
