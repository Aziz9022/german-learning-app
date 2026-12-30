import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  Layers,
  RotateCcw,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { CollapsibleFilters } from '../../components/ui/CollapsibleFilters';
import { InfoPopover } from '../../components/ui/InfoPopover';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import {
  buildExternalDictionaryLinks,
  filterAndRankVocab,
  searchTopicSets,
  type DictionaryArticleFilter,
  type DictionaryTypeFilter,
} from '../../lib/dictionarySearch';
import { speakGerman } from '../../lib/tts';
import { loadTopics, loadVocab } from '../../lib/vocabData';
import type { TopicSet, VocabItem } from '../../types/content';

const PAGE_SIZE = 24;

const TYPE_OPTIONS: Array<{ id: DictionaryTypeFilter; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'noun', label: 'Nouns' },
  { id: 'verb', label: 'Verbs' },
  { id: 'adjective', label: 'Adjectives' },
  { id: 'compound', label: 'Compounds' },
  { id: 'phrase', label: 'Phrases' },
  { id: 'topic', label: 'Topics' },
];

const ARTICLE_OPTIONS: Array<{ id: DictionaryArticleFilter; label: string }> = [
  { id: 'all', label: 'All Articles' },
  { id: 'der', label: 'der' },
  { id: 'die', label: 'die' },
  { id: 'das', label: 'das' },
];

export function DictionaryPage() {
  const { state } = useAppState();
  const [searchParams] = useSearchParams();

  const [vocab, setVocab] = useState<VocabItem[]>([]);
  const [topics, setTopics] = useState<TopicSet[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [typeFilter, setTypeFilter] = useState<DictionaryTypeFilter>('all');
  const [articleFilter, setArticleFilter] = useState<DictionaryArticleFilter>('all');
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [page, setPage] = useState(1);

  const fetchData = useCallback(() => {
    setStatus('loading');
    setErrorMsg(null);
    Promise.all([loadVocab(), loadTopics().catch(() => [] as TopicSet[])])
      .then(([vocabData, topicsData]) => {
        setVocab(vocabData);
        setTopics(topicsData);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load dictionary.');
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const topicGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of vocab) {
      if (item.category === 'topic' && item.tags[0]) {
        counts.set(item.tags[0], (counts.get(item.tags[0]) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [vocab]);

  const results = useMemo(
    () =>
      filterAndRankVocab(vocab, {
        query,
        type: typeFilter,
        article: articleFilter,
        cefr: cefrFilter,
        topic: selectedTopic,
      }),
    [vocab, query, typeFilter, articleFilter, cefrFilter, selectedTopic],
  );

  const matchingTopicSets = useMemo(() => {
    if (selectedTopic === 'all' && !query.trim()) return [];
    return searchTopicSets(topics, query, selectedTopic).slice(0, 8);
  }, [topics, query, selectedTopic]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return results.slice(start, start + PAGE_SIZE);
  }, [results, safePage]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setPage(1);
  };

  const handleResetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setArticleFilter('all');
    setCefrFilter('all');
    setSelectedTopic('all');
    setPage(1);
  };

  const activeFilterCount =
    (typeFilter !== 'all' ? 1 : 0) +
    (articleFilter !== 'all' ? 1 : 0) +
    (cefrFilter !== 'all' ? 1 : 0) +
    (selectedTopic !== 'all' ? 1 : 0);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
          Dictionary
        </h1>
        <p className="mt-1 text-sm text-[var(--app-text-muted)]">
          Search across {vocab.length > 0 ? vocab.length.toLocaleString() : '2,900+'} German words,
          phrases, and examples.
        </p>
      </header>

      {/* Primary Search Bar */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--app-text-muted)]"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search German or English word"
          placeholder="Search German word, article (e.g. der Hund), phrase, or English..."
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          className="w-full rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] py-3 pl-11 pr-10 text-sm text-[var(--app-text)] shadow-xs placeholder:text-[var(--app-text-muted)] focus:border-[var(--app-accent)] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => handleQueryChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--app-text-muted)] hover:text-[var(--app-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Collapsible Type / Gender / CEFR Filters */}
      <CollapsibleFilters
        label="Type, Gender & Level Filters"
        summary={`${typeFilter === 'all' ? 'All types' : typeFilter} · ${articleFilter === 'all' ? 'All articles' : articleFilter} · ${cefrFilter === 'all' ? 'All levels' : cefrFilter}`}
        activeCount={activeFilterCount}
        onReset={handleResetFilters}
      >
        <div role="group" aria-label="Word type filters" className="flex flex-wrap gap-1.5">
          {TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setTypeFilter(opt.id);
                setPage(1);
              }}
              aria-pressed={typeFilter === opt.id}
              className={[
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                typeFilter === opt.id
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Article gender filters" className="flex flex-wrap gap-1.5">
          {ARTICLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setArticleFilter(opt.id);
                setPage(1);
              }}
              aria-pressed={articleFilter === opt.id}
              className={[
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                articleFilter === opt.id
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div role="group" aria-label="CEFR level filters" className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[var(--app-text-muted)]">Level:</span>
          <button
            type="button"
            onClick={() => {
              setCefrFilter('all');
              setPage(1);
            }}
            aria-pressed={cefrFilter === 'all'}
            className={[
              'rounded-lg px-2.5 py-1 text-xs font-semibold',
              cefrFilter === 'all'
                ? 'bg-[var(--app-accent)] text-white'
                : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
            ].join(' ')}
          >
            All
          </button>
          {CEFR_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                setCefrFilter(lvl);
                setPage(1);
              }}
              aria-pressed={cefrFilter === lvl}
              className={[
                'rounded-lg px-2.5 py-1 text-xs font-semibold',
                cefrFilter === lvl
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
              ].join(' ')}
            >
              {lvl}
            </button>
          ))}
        </div>
      </CollapsibleFilters>

      {topicGroups.length > 0 && (
        <CollapsibleFilters
          label="Browse by Topic"
          summary={
            selectedTopic === 'all'
              ? `${topicGroups.length} thematic sets`
              : `Topic: ${selectedTopic}`
          }
          activeCount={selectedTopic !== 'all' ? 1 : 0}
          onReset={
            selectedTopic !== 'all'
              ? () => {
                  setSelectedTopic('all');
                  setPage(1);
                }
              : undefined
          }
        >
          <div role="group" aria-label="Browse by topic" className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedTopic('all');
                setPage(1);
              }}
              aria-pressed={selectedTopic === 'all'}
              className={[
                'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                selectedTopic === 'all'
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
              ].join(' ')}
            >
              All Topics
            </button>
            {topicGroups.map((grp) => (
              <button
                key={grp.name}
                type="button"
                onClick={() => {
                  setSelectedTopic(grp.name);
                  setPage(1);
                }}
                aria-pressed={selectedTopic === grp.name}
                className={[
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                  selectedTopic === grp.name
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'bg-[var(--app-surface-alt)] text-[var(--app-text)] hover:opacity-90',
                ].join(' ')}
              >
                {grp.name} ({grp.count})
              </button>
            ))}
          </div>

          {selectedTopic !== 'all' && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--app-border)] pt-2.5 text-xs">
              <span className="text-[var(--app-text-muted)]">
                Filtering dictionary entries tagged <strong>{selectedTopic}</strong>
              </span>
              <Link
                to={`/flashcards?deck=topic&topic=${encodeURIComponent(selectedTopic)}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--app-accent-text)] hover:underline"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Practice {selectedTopic} Flashcards
              </Link>
            </div>
          )}
        </CollapsibleFilters>
      )}

      {matchingTopicSets.length > 0 && (
        <section
          aria-label="Matching thematic dictionary sheets"
          className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-accent-soft)] p-4"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--app-accent-text)]">
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            Thematic Topic Sets
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {matchingTopicSets.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => {
                  setSelectedTopic(topic.topic);
                  setPage(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 text-xs font-medium text-[var(--app-text)] hover:border-[var(--app-accent)]"
              >
                <span>{topic.titleDe}</span>
                <span className="text-[var(--app-text-muted)]">· {topic.titleEn}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {status === 'loading' && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]">
          Loading dictionary entries...
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--die-border)] bg-[var(--die-bg)] p-6 text-center text-[var(--die-text)]"
        >
          <p className="text-sm font-semibold">{errorMsg ?? 'Could not load dictionary.'}</p>
          <button
            type="button"
            onClick={fetchData}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {status === 'ready' && results.length === 0 && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-8 text-center shadow-xs">
          <h2 className="text-lg font-bold text-[var(--app-text)]">
            No local matches found{query.trim() ? ` for "${query.trim()}"` : ''}
          </h2>
          <p className="mt-1 text-sm text-[var(--app-text-muted)]">
            Reset your filters or look up this term in an external German reference:
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {buildExternalDictionaryLinks(query).map((ext) => (
              <a
                key={ext.label}
                href={ext.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-xs font-semibold text-[var(--app-text)] hover:opacity-90"
              >
                {ext.label}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset filters
          </button>
        </div>
      )}

      {/* Results Grid */}
      {status === 'ready' && results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--app-text-muted)]">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, results.length)} of{' '}
              {results.length.toLocaleString()} entries
            </span>
            <span>
              Page {safePage} of {totalPages}
            </span>
          </div>

          <div className="grid gap-3.5 md:grid-cols-2">
            {pageItems.map((item) => {
              const spoken = item.article ? `${item.article} ${item.german}` : item.german;
              const externalLinks = buildExternalDictionaryLinks(item.german);

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.article && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getArticleBadgeClasses(item.article)}`}
                          >
                            {item.article}
                          </span>
                        )}
                        <h2 className="text-lg font-bold text-[var(--app-text)]">
                          {item.german}
                        </h2>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(item.cefr)}`}
                        >
                          {item.cefr}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Speak ${spoken}`}
                          onClick={() => speakGerman(spoken, state.settings)}
                          className="rounded-lg border border-[var(--app-border)] p-1.5 text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
                        >
                          <Volume2 className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
                        </button>

                        <InfoPopover
                          buttonLabel="Lookup"
                          title={`External Dictionaries: ${item.german}`}
                          icon={<ExternalLink className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />}
                          buttonClassName="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] px-2 py-1.5 text-[11px] font-semibold text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)] hover:text-[var(--app-text)]"
                        >
                          <p className="mb-3 text-xs text-[var(--app-text-muted)]">
                            Open <strong>{item.german}</strong> in an external German reference:
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {externalLinks.map((ext) => (
                              <a
                                key={ext.label}
                                href={ext.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-between rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
                              >
                                {ext.label}
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        </InfoPopover>
                      </div>
                    </div>

                    <p className="mt-1.5 text-sm font-semibold text-[var(--app-accent-text)]">
                      {item.english}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--app-text-muted)]">
                      {item.category} · {item.type}
                    </p>

                    <div className="mt-3 rounded-xl bg-[var(--app-surface-alt)] p-3 text-xs">
                      <p className="font-medium text-[var(--app-text)]">{item.exampleDe}</p>
                      <p className="mt-0.5 text-[var(--app-text-muted)]">{item.exampleEn}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Dictionary pagination"
              className="flex items-center justify-center gap-3 pt-2"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--app-text)] hover:bg-[var(--app-surface-alt)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="text-sm font-medium text-[var(--app-text-muted)]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--app-text)] hover:bg-[var(--app-surface-alt)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
