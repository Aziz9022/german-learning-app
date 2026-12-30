import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RotateCcw,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import {
  buildExternalDictionaryLinks,
  filterAndRankVocab,
  searchNote6Topics,
  type DictionaryArticleFilter,
  type DictionaryTypeFilter,
} from '../../lib/dictionarySearch';
import { speakGerman } from '../../lib/tts';
import { loadLessonsIndex, loadVocab } from '../../lib/vocabData';
import type { LessonSummary, VocabItem } from '../../types/content';

const PAGE_SIZE = 24;

const TYPE_OPTIONS: Array<{ id: DictionaryTypeFilter; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'noun', label: 'Nouns' },
  { id: 'verb', label: 'Verbs' },
  { id: 'adjective', label: 'Adjectives' },
  { id: 'compound', label: 'Compounds' },
  { id: 'phrase', label: 'Phrases' },
];

const ARTICLE_OPTIONS: Array<{ id: DictionaryArticleFilter; label: string }> = [
  { id: 'all', label: 'All Articles' },
  { id: 'der', label: 'der' },
  { id: 'die', label: 'die' },
  { id: 'das', label: 'das' },
];

export function DictionaryPage() {
  const { state } = useAppState();
  const [vocab, setVocab] = useState<VocabItem[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<DictionaryTypeFilter>('all');
  const [articleFilter, setArticleFilter] = useState<DictionaryArticleFilter>('all');
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>('all');
  const [page, setPage] = useState(1);

  const fetchData = useCallback(() => {
    setStatus('loading');
    setErrorMsg(null);
    Promise.all([loadVocab(), loadLessonsIndex().catch(() => [] as LessonSummary[])])
      .then(([vocabData, lessonsData]) => {
        setVocab(vocabData);
        setLessons(lessonsData);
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

  const results = useMemo(
    () =>
      filterAndRankVocab(vocab, {
        query,
        type: typeFilter,
        article: articleFilter,
        cefr: cefrFilter,
      }),
    [vocab, query, typeFilter, articleFilter, cefrFilter],
  );

  const matchingNote6Topics = useMemo(
    () => searchNote6Topics(lessons, query),
    [lessons, query],
  );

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
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Internal Dictionary
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Search across {vocab.length > 0 ? vocab.length.toLocaleString() : '2,500+'} German words,
          examples, and visual topic sheets.
        </p>
      </header>

      {/* Search & Filters */}
      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search German or English word"
            placeholder="Search German word, article (e.g. der Hund), English meaning, or example..."
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-stone-50/50 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => handleQueryChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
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
                    ? 'bg-indigo-600 text-white'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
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
                    ? 'bg-teal-600 text-white'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
                ].join(' ')}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div role="group" aria-label="CEFR level filters" className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Level:
          </span>
          <button
            type="button"
            onClick={() => {
              setCefrFilter('all');
              setPage(1);
            }}
            aria-pressed={cefrFilter === 'all'}
            className={[
              'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
              cefrFilter === 'all'
                ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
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
                'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                cefrFilter === lvl
                  ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                  : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
              ].join(' ')}
            >
              {lvl}
            </button>
          ))}
        </div>
      </section>

      {/* Matching note6 Visual Topics Strip */}
      {matchingNote6Topics.length > 0 && (
        <section
          aria-label="Matching visual dictionary topics"
          className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 dark:border-teal-900/60 dark:bg-teal-950/30"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-teal-900 dark:text-teal-200">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Matching Visual Topics (note6)
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {matchingNote6Topics.map((topic) => (
              <Link
                key={topic.id}
                to={`/grammar?lesson=${encodeURIComponent(topic.id)}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-slate-800 dark:text-teal-200"
              >
                {topic.title}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Loading / Error */}
      {status === 'loading' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-300">
          Loading dictionary entries...
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900/60 dark:bg-rose-950/30"
        >
          <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
            {errorMsg ?? 'Could not load dictionary.'}
          </p>
          <button
            type="button"
            onClick={fetchData}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* No Match Empty State with External Lookup Links */}
      {status === 'ready' && results.length === 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            No local matches found{query.trim() ? ` for "${query.trim()}"` : ''}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Reset your filters or look up this term in an external German reference:
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {buildExternalDictionaryLinks(query).map((ext) => (
              <a
                key={ext.label}
                href={ext.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                {ext.label}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset filters
          </button>
        </div>
      )}

      {/* Results List */}
      {status === 'ready' && results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, results.length)} of{' '}
              {results.length.toLocaleString()} entries
            </span>
            <span>
              Page {safePage} of {totalPages}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {pageItems.map((item) => {
              const spoken = item.article ? `${item.article} ${item.german}` : item.german;
              const externalLinks = buildExternalDictionaryLinks(item.german);

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]"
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
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                          {item.german}
                        </h2>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(item.cefr)}`}
                        >
                          {item.cefr}
                        </span>
                      </div>

                      <button
                        type="button"
                        aria-label={`Speak ${spoken}`}
                        onClick={() => speakGerman(spoken, state.settings)}
                        className="shrink-0 rounded-lg border border-stone-200 p-2 text-slate-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-indigo-950"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="mt-1 text-sm font-medium text-indigo-700 dark:text-indigo-300">
                      {item.english}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.category} · {item.type}
                    </p>

                    <div className="mt-3 rounded-xl bg-stone-50 p-3 text-xs dark:bg-slate-800/80">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {item.exampleDe}
                      </p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                        {item.exampleEn}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3 dark:border-slate-700/70">
                    {externalLinks.map((ext) => (
                      <a
                        key={ext.label}
                        href={ext.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950"
                      >
                        {ext.label}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Dictionary pagination"
              className="flex items-center justify-center gap-3 pt-2"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-200"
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
