import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Circle,
  ImageOff,
  RotateCcw,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useSearchParams } from 'react-router-dom';
import remarkGfm from 'remark-gfm';
import { useAppState } from '../../app/AppStateContext';
import { assetUrl } from '../../lib/assets';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { speakGerman } from '../../lib/tts';
import { loadLessonDetail, loadLessonsIndex } from '../../lib/vocabData';
import type { CollectionId, LessonDetail, LessonSummary } from '../../types/content';

type CollectionFilter = 'all' | CollectionId;

const COLLECTION_OPTIONS: Array<{ id: CollectionFilter; label: string }> = [
  { id: 'all', label: 'All Collections' },
  { id: 'advanced', label: 'C1–C2 Grammar' },
  { id: 'notes1', label: 'Course (notes1)' },
  { id: 'notes3', label: 'Verb Drills (notes3)' },
  { id: 'note4', label: 'Practical Guide (note4)' },
  { id: 'note5', label: 'Reference (note5)' },
  { id: 'note6', label: 'Visual Topics (note6)' },
];

const SIDEBAR_PAGE_SIZE = 40;

function LessonImage({ src, alt }: { src?: string; alt?: string }) {
  const [failed, setFailed] = useState(false);
  const resolved = src ? (src.startsWith('http') ? src : assetUrl(src)) : '';

  if (!resolved || failed) {
    return (
      <span className="my-3 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
        <ImageOff className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <span>Image unavailable: {alt || 'Lesson diagram'}</span>
      </span>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt || 'Lesson illustration'}
      loading="lazy"
      onError={() => setFailed(true)}
      className="my-4 max-h-[420px] max-w-full rounded-xl border border-stone-200 bg-white p-1 shadow-xs dark:border-slate-700"
    />
  );
}

export function GrammarPage() {
  const { state, toggleLessonCompleted, toggleBookmark } = useAppState();
  const [searchParams, setSearchParams] = useSearchParams();

  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [indexStatus, setIndexStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [indexError, setIndexError] = useState<string | null>(null);

  const [collectionFilter, setCollectionFilter] = useState<CollectionFilter>('all');
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>('all');
  const [query, setQuery] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(SIDEBAR_PAGE_SIZE);

  const [selectedId, setSelectedId] = useState<string | null>(() => searchParams.get('lesson'));
  const [mobileShowReader, setMobileShowReader] = useState(Boolean(searchParams.get('lesson')));

  const [detail, setDetail] = useState<LessonDetail | null>(null);
  const [detailStatus, setDetailStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  const fetchIndex = useCallback(() => {
    setIndexStatus('loading');
    setIndexError(null);
    loadLessonsIndex()
      .then((data) => {
        setLessons(data);
        setIndexStatus('ready');
      })
      .catch((err: unknown) => {
        setIndexError(err instanceof Error ? err.message : 'Unable to load lessons.');
        setIndexStatus('error');
      });
  }, []);

  useEffect(() => {
    fetchIndex();
  }, [fetchIndex]);

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((lesson) => {
      if (collectionFilter !== 'all' && lesson.collection !== collectionFilter) return false;
      if (cefrFilter !== 'all' && lesson.cefr !== cefrFilter) return false;
      if (bookmarkedOnly && !state.bookmarks.includes(lesson.id)) return false;
      if (q) {
        return (
          lesson.title.toLowerCase().includes(q) ||
          lesson.section.toLowerCase().includes(q) ||
          lesson.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [lessons, collectionFilter, cefrFilter, bookmarkedOnly, query, state.bookmarks]);

  const activeLessonSummary = useMemo(() => {
    if (selectedId) {
      const found = filteredLessons.find((l) => l.id === selectedId) ?? lessons.find((l) => l.id === selectedId);
      if (found) return found;
    }
    return filteredLessons[0] ?? null;
  }, [selectedId, filteredLessons, lessons]);

  useEffect(() => {
    if (!activeLessonSummary) {
      setDetail(null);
      setDetailStatus('idle');
      return;
    }
    let active = true;
    setDetailStatus('loading');
    loadLessonDetail(activeLessonSummary.contentPath)
      .then((loaded) => {
        if (active) {
          setDetail(loaded);
          setDetailStatus('ready');
        }
      })
      .catch(() => {
        if (active) {
          setDetail(null);
          setDetailStatus('error');
        }
      });

    return () => {
      active = false;
    };
  }, [activeLessonSummary]);

  const handleSelectLesson = (lessonId: string) => {
    setSelectedId(lessonId);
    setMobileShowReader(true);
    setSearchParams({ lesson: lessonId }, { replace: true });
  };

  const handleResetFilters = () => {
    setCollectionFilter('all');
    setCefrFilter('all');
    setQuery('');
    setBookmarkedOnly(false);
    setVisibleCount(SIDEBAR_PAGE_SIZE);
  };

  const isCompleted = activeLessonSummary
    ? state.completedLessons.includes(activeLessonSummary.id)
    : false;
  const isBookmarked = activeLessonSummary
    ? state.bookmarks.includes(activeLessonSummary.id)
    : false;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Grammar &amp; Courses
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            Browse {lessons.length > 0 ? lessons.length : '452'} structured lessons from A1 basics
            to C2 advanced grammar.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            Completed: {state.completedLessons.length}
          </span>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
            Bookmarked: {state.bookmarks.length}
          </span>
        </div>
      </header>

      {/* Filter Bar */}
      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search lessons by title or topic"
              placeholder="Search lessons (e.g. Konjunktiv, Passiv, Chapter 1, Haus)..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(SIDEBAR_PAGE_SIZE);
              }}
              className="w-full rounded-xl border border-stone-300 bg-stone-50/50 py-2 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear lesson search"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setBookmarkedOnly((b) => !b)}
            aria-pressed={bookmarkedOnly}
            className={[
              'inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors',
              bookmarkedOnly
                ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                : 'border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200',
            ].join(' ')}
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            Bookmarked Only
          </button>
        </div>

        <div role="group" aria-label="Collection filters" className="flex flex-wrap gap-1.5">
          {COLLECTION_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setCollectionFilter(opt.id);
                setVisibleCount(SIDEBAR_PAGE_SIZE);
              }}
              aria-pressed={collectionFilter === opt.id}
              className={[
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                collectionFilter === opt.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div role="group" aria-label="CEFR level filters" className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Level:
          </span>
          <button
            type="button"
            onClick={() => setCefrFilter('all')}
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
              onClick={() => setCefrFilter(lvl)}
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

      {indexStatus === 'loading' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-300">
          Loading grammar &amp; course index...
        </div>
      )}

      {indexStatus === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900/60 dark:bg-rose-950/30"
        >
          <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
            {indexError ?? 'Could not load lessons.'}
          </p>
          <button
            type="button"
            onClick={fetchIndex}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {indexStatus === 'ready' && filteredLessons.length === 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
            No lessons match your filters
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Clear your search, collection, or CEFR filter to browse all lessons.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset filters
          </button>
        </div>
      )}

      {/* Split Master-Detail Reader */}
      {indexStatus === 'ready' && filteredLessons.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Lesson List */}
          <aside
            aria-label="Lesson list"
            className={[
              'space-y-2 lg:col-span-4',
              mobileShowReader ? 'hidden lg:block' : 'block',
            ].join(' ')}
          >
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {filteredLessons.length} {filteredLessons.length === 1 ? 'lesson' : 'lessons'} found
            </p>
            <div className="max-h-[68vh] space-y-2 overflow-y-auto pr-1">
              {filteredLessons.slice(0, visibleCount).map((lesson) => {
                const selected = activeLessonSummary?.id === lesson.id;
                const done = state.completedLessons.includes(lesson.id);
                const bookmarked = state.bookmarks.includes(lesson.id);

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => handleSelectLesson(lesson.id)}
                    className={[
                      'w-full rounded-xl border p-3.5 text-left transition-colors',
                      selected
                        ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/50'
                        : 'border-stone-200 bg-white hover:bg-stone-50 dark:border-slate-700 dark:bg-[#1E293B] dark:hover:bg-slate-800',
                    ].join(' ')}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {lesson.title}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        {bookmarked && (
                          <Bookmark
                            className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                            aria-label="Bookmarked"
                          />
                        )}
                        {done && (
                          <CheckCircle2
                            className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                            aria-label="Completed"
                          />
                        )}
                      </div>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-bold ${getCefrBadgeClasses(lesson.cefr)}`}
                      >
                        {lesson.cefr}
                      </span>
                      <span className="rounded bg-stone-100 px-1.5 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {lesson.collection}
                      </span>
                      {lesson.imageCount > 0 && (
                        <span className="text-slate-500 dark:text-slate-400">
                          {lesson.imageCount} img
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              {visibleCount < filteredLessons.length && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + SIDEBAR_PAGE_SIZE)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Show more ({filteredLessons.length - visibleCount} remaining)
                </button>
              )}
            </div>
          </aside>

          {/* Lesson Content Pane */}
          <article
            aria-label="Lesson reader"
            className={[
              'rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-slate-700 dark:bg-[#1E293B] lg:col-span-8',
              mobileShowReader ? 'block' : 'hidden lg:block',
            ].join(' ')}
          >
            {activeLessonSummary && (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4 dark:border-slate-700">
                  <div>
                    <button
                      type="button"
                      onClick={() => setMobileShowReader(false)}
                      className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 lg:hidden"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Back to lesson list
                    </button>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-bold ${getCefrBadgeClasses(activeLessonSummary.cefr)}`}
                      >
                        {activeLessonSummary.cefr}
                      </span>
                      <span className="font-semibold text-slate-500 dark:text-slate-400">
                        {activeLessonSummary.collection} · {activeLessonSummary.section}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white">
                      {activeLessonSummary.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speakGerman(activeLessonSummary.title, state.settings)
                      }
                      aria-label="Speak lesson title"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Speak
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(activeLessonSummary.id)}
                      aria-pressed={isBookmarked}
                      className={[
                        'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                        isBookmarked
                          ? 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                          : 'border-stone-200 text-slate-700 hover:bg-stone-50 dark:border-slate-600 dark:text-slate-200',
                      ].join(' ')}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLessonCompleted(activeLessonSummary.id)}
                      aria-pressed={isCompleted}
                      className={[
                        'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                        isCompleted
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                          : 'border-stone-200 text-slate-700 hover:bg-stone-50 dark:border-slate-600 dark:text-slate-200',
                      ].join(' ')}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isCompleted ? 'Completed' : 'Mark Completed'}
                    </button>
                  </div>
                </div>

                {detailStatus === 'loading' && (
                  <p className="py-8 text-sm text-slate-500 dark:text-slate-400">
                    Loading lesson content...
                  </p>
                )}

                {detailStatus === 'error' && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
                  >
                    Unable to load this lesson file.
                  </div>
                )}

                {detailStatus === 'ready' && detail && (
                  <div className="space-y-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h1: ({ children }) => (
                          <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
                            {children}
                          </h1>
                        ),
                        h2: ({ children }) => (
                          <h2 className="mt-5 border-b border-stone-200 pb-1 text-lg font-bold text-slate-900 dark:border-slate-700 dark:text-white">
                            {children}
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                            {children}
                          </h3>
                        ),
                        h4: ({ children }) => (
                          <h4 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                            {children}
                          </h4>
                        ),
                        p: ({ children }) => <p className="leading-relaxed">{children}</p>,
                        ul: ({ children }) => (
                          <ul className="list-disc space-y-1 pl-5">{children}</ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="list-decimal space-y-1 pl-5">{children}</ol>
                        ),
                        blockquote: ({ children }) => (
                          <blockquote className="rounded-r-xl border-l-4 border-indigo-400 bg-indigo-50/50 px-4 py-2 text-slate-700 dark:bg-indigo-950/30 dark:text-slate-200">
                            {children}
                          </blockquote>
                        ),
                        code: ({ children }) => (
                          <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                            {children}
                          </code>
                        ),
                        table: ({ children }) => (
                          <div className="my-4 overflow-x-auto rounded-xl border border-stone-200 dark:border-slate-700">
                            <table className="min-w-full divide-y divide-stone-200 text-left text-xs dark:divide-slate-700">
                              {children}
                            </table>
                          </div>
                        ),
                        thead: ({ children }) => (
                          <thead className="bg-stone-100 font-semibold text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                            {children}
                          </thead>
                        ),
                        th: ({ children }) => <th className="px-3 py-2">{children}</th>,
                        td: ({ children }) => (
                          <td className="border-t border-stone-200 px-3 py-2 dark:border-slate-700">
                            {children}
                          </td>
                        ),
                        a: ({ href, children }) => (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-indigo-600 underline hover:text-indigo-800 dark:text-indigo-400"
                          >
                            {children}
                          </a>
                        ),
                        img: ({ src, alt }) => <LessonImage src={src} alt={alt} />,
                      }}
                    >
                      {detail.markdown}
                    </ReactMarkdown>
                  </div>
                )}
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
