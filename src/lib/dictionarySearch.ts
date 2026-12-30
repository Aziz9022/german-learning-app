import type { Article, CefrLevel, TopicSet, VocabItem, VocabType } from '../types/content';

export type DictionaryTypeFilter = 'all' | 'topic' | VocabType;
export type DictionaryArticleFilter = 'all' | Exclude<Article, null>;

export interface DictionaryFilters {
  query: string;
  type: DictionaryTypeFilter;
  article: DictionaryArticleFilter;
  cefr?: 'all' | CefrLevel;
  topic?: string;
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
    if (filters.type === 'topic') {
      if (item.category !== 'topic') return false;
    } else if (filters.type !== 'all' && item.type !== filters.type) {
      return false;
    }
    if (filters.topic && filters.topic !== 'all') {
      const targetTopic = filters.topic.toLowerCase();
      const matchesTopic = item.tags.some((t) => t.toLowerCase() === targetTopic);
      if (!matchesTopic) return false;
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
      item.category.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q))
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

export function searchTopicSets(
  topics: TopicSet[],
  query: string,
  selectedTopic = 'all',
): TopicSet[] {
  const q = query.trim().toLowerCase();
  return topics.filter((t) => {
    if (selectedTopic !== 'all' && t.topic.toLowerCase() !== selectedTopic.toLowerCase()) {
      return false;
    }
    if (!q) return true;
    return (
      t.topic.toLowerCase().includes(q) ||
      t.titleDe.toLowerCase().includes(q) ||
      t.titleEn.toLowerCase().includes(q) ||
      t.subtopics.some((s) => s.toLowerCase().includes(q))
    );
  });
}
