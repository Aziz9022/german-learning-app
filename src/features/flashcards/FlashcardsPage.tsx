import {
  CheckCircle2,
  Layers,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppState } from '../../app/AppStateContext';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { formatIntervalPreview, isCardDue, reviewCardSm2, type SrsRating } from '../../lib/sm2';
import { speakGerman } from '../../lib/tts';
import { loadVocab } from '../../lib/vocabData';
import type { VocabItem } from '../../types/content';

type DeckFilter = 'all' | 'due' | 'noun' | 'verb' | 'adjective' | 'compound' | 'phrase';

const DECK_OPTIONS: Array<{ id: DeckFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'due', label: 'Due Now' },
  { id: 'noun', label: 'Nouns' },
  { id: 'verb', label: 'Verbs' },
  { id: 'adjective', label: 'Adjectives' },
  { id: 'compound', label: 'Compound Words' },
  { id: 'phrase', label: 'Phrases & Idioms' },
];

const NOUN_SUBCATEGORIES = ['All', 'People', 'Places', 'Things', 'Visual Topics'] as const;

export function FlashcardsPage() {
  const { state, recordFlashcardReview } = useAppState();
  const [vocab, setVocab] = useState<VocabItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [deck, setDeck] = useState<DeckFilter>('all');
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>('all');
  const [nounCategory, setNounCategory] = useState<string>('All');
  const [queue, setQueue] = useState<VocabItem[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);

  const fetchDeckData = useCallback(() => {
    setStatus('loading');
    setErrorMsg(null);
    loadVocab()
      .then((data) => {
        setVocab(data);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load flashcards.');
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    fetchDeckData();
  }, [fetchDeckData]);

  const dueCount = useMemo(
    () => vocab.filter((item) => isCardDue(state.srs[item.id])).length,
    [vocab, state.srs],
  );

  // Rebuild session queue whenever vocab or deck filters change
  useEffect(() => {
    if (status !== 'ready') return;
    const filtered = vocab.filter((item) => {
      if (cefrFilter !== 'all' && item.cefr !== cefrFilter) return false;
      if (deck === 'due') return isCardDue(state.srs[item.id]);
      if (deck === 'noun') {
        if (item.type !== 'noun') return false;
        if (nounCategory !== 'All' && item.category !== nounCategory) return false;
        return true;
      }
      if (deck !== 'all' && item.type !== deck) return false;
      return true;
    });

    // Prioritize due cards first in non-"due" decks
    const ordered =
      deck === 'due'
        ? filtered
        : [...filtered].sort((a, b) => {
            const aDue = isCardDue(state.srs[a.id]) ? 0 : 1;
            const bDue = isCardDue(state.srs[b.id]) ? 0 : 1;
            return aDue - bDue;
          });

    setQueue(ordered);
    setIndex(0);
    setFlipped(false);
    // Intentionally rebuild only when deck/category/cefr/load status changes, not on every single rating
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vocab, status, deck, cefrFilter, nounCategory]);

  const currentCard = queue[index] ?? null;

  const handleResetFilters = () => {
    setDeck('all');
    setCefrFilter('all');
    setNounCategory('All');
    setSessionReviewed(0);
  };

  const handleRate = useCallback(
    (rating: SrsRating) => {
      if (!currentCard) return;
      const nextCardState = reviewCardSm2(state.srs[currentCard.id], rating);
      recordFlashcardReview(currentCard.id, nextCardState);
      setSessionReviewed((c) => c + 1);
      setFlipped(false);

      if (rating === 'again' && queue.length > 1) {
        // Re-insert missed card a few steps ahead in this session
        setQueue((prev) => {
          const next = [...prev];
          const insertAt = Math.min(next.length, index + 4);
          next.splice(insertAt, 0, currentCard);
          return next;
        });
      }
      setIndex((i) => i + 1);
    },
    [currentCard, index, queue.length, recordFlashcardReview, state.srs],
  );

  // Keyboard shortcuts: 1-4 to rate when flipped
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!flipped || !currentCard) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === '1') handleRate('again');
      else if (e.key === '2') handleRate('hard');
      else if (e.key === '3') handleRate('good');
      else if (e.key === '4') handleRate('easy');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipped, currentCard, handleRate]);

  const handleRestartDeck = () => {
    setIndex(0);
    setFlipped(false);
    setSessionReviewed(0);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Flashcards
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            SM-2 spaced repetition · Press <kbd className="rounded bg-stone-200 px-1.5 py-0.5 text-xs dark:bg-slate-700">Space</kbd> to flip
          </p>
        </div>
        {status === 'ready' && (
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
              Due: {dueCount}
            </span>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
              Session: {sessionReviewed}
            </span>
          </div>
        )}
      </header>

      {/* Deck Filters */}
      <div className="space-y-2">
        <div role="group" aria-label="Deck filters" className="flex flex-wrap gap-2">
          {DECK_OPTIONS.map((opt) => {
            const active = deck === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDeck(opt.id)}
                aria-pressed={active}
                className={[
                  'rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors',
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-stone-200 bg-white text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:bg-slate-800',
                ].join(' ')}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {deck === 'noun' && (
          <div role="group" aria-label="Noun categories" className="flex flex-wrap gap-1.5">
            {NOUN_SUBCATEGORIES.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setNounCategory(sub)}
                aria-pressed={nounCategory === sub}
                className={[
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                  nounCategory === sub
                    ? 'bg-teal-600 text-white'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
                ].join(' ')}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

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
      </div>

      {/* Loading / Error */}
      {status === 'loading' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-300">
          Loading flashcards...
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900/60 dark:bg-rose-950/30"
        >
          <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
            {errorMsg ?? 'Could not load vocabulary deck.'}
          </p>
          <button
            type="button"
            onClick={fetchDeckData}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Empty Deck State */}
      {status === 'ready' && queue.length === 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <Layers className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
            No cards match this filter
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {deck === 'due'
              ? 'You are all caught up on due reviews! Switch to All cards or reset filters to keep practicing.'
              : 'Try clearing your category filter to view available cards.'}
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

      {/* Deck Finished State */}
      {status === 'ready' && queue.length > 0 && !currentCard && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-10 text-center shadow-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
            Deck Complete!
          </h2>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            You reviewed {sessionReviewed} {sessionReviewed === 1 ? 'card' : 'cards'} in this session.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleRestartDeck}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Review Deck Again
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              Reset filters
            </button>
          </div>
        </div>
      )}

      {/* Active Flashcard */}
      {status === 'ready' && currentCard && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>
              Card {index + 1} of {queue.length} · {currentCard.category}
            </span>
            <span>{flipped ? 'Back (Answer)' : 'Front (Prompt)'}</span>
          </div>

          <div
            role="button"
            tabIndex={0}
            aria-pressed={flipped}
            aria-label={
              flipped
                ? `Flashcard back for ${currentCard.german}. Press Space to flip.`
                : `Flashcard front for ${currentCard.german}. Press Space to reveal translation.`
            }
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            className="min-h-[270px] cursor-pointer rounded-3xl border border-stone-200 bg-white p-8 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-[#1E293B] dark:hover:border-indigo-500"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {currentCard.article && (
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${getArticleBadgeClasses(currentCard.article)}`}
                  >
                    {currentCard.article}
                  </span>
                )}
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {currentCard.type}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getCefrBadgeClasses(currentCard.cefr)}`}
                >
                  {currentCard.cefr}
                </span>
              </div>

              <button
                type="button"
                aria-label={`Speak ${currentCard.german}`}
                onClick={(e) => {
                  e.stopPropagation();
                  const spokenText = currentCard.article
                    ? `${currentCard.article} ${currentCard.german}`
                    : currentCard.german;
                  speakGerman(spokenText, state.settings);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-indigo-950"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Speak
              </button>
            </div>

            <div className="mt-8 text-center">
              <p className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                {currentCard.article ? `${currentCard.article} ` : ''}
                {currentCard.german}
              </p>

              {!flipped ? (
                <p className="mt-8 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Click card or press Space to reveal meaning &amp; example
                </p>
              ) : (
                <div className="mt-6 space-y-4 border-t border-stone-200 pt-6 text-left dark:border-slate-700">
                  <p className="text-center text-xl font-semibold text-indigo-700 dark:text-indigo-300">
                    {currentCard.english}
                  </p>
                  <div className="rounded-2xl bg-stone-50 p-4 dark:bg-slate-800/80">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {currentCard.exampleDe}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {currentCard.exampleEn}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Speak example sentence"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakGerman(currentCard.exampleDe, state.settings);
                        }}
                        className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-stone-200 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SM-2 Rating Controls */}
          {flipped ? (
            <div
              role="group"
              aria-label="Recall rating"
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
            >
              {(
                [
                  {
                    rating: 'again',
                    label: 'Again',
                    key: '1',
                    cls: 'border-rose-200 bg-rose-50 text-rose-900 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200',
                  },
                  {
                    rating: 'hard',
                    label: 'Hard',
                    key: '2',
                    cls: 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200',
                  },
                  {
                    rating: 'good',
                    label: 'Good',
                    key: '3',
                    cls: 'border-indigo-200 bg-indigo-50 text-indigo-900 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200',
                  },
                  {
                    rating: 'easy',
                    label: 'Easy',
                    key: '4',
                    cls: 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200',
                  },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.rating}
                  type="button"
                  onClick={() => handleRate(btn.rating)}
                  className={`flex flex-col items-center rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${btn.cls}`}
                >
                  <span>
                    {btn.label}{' '}
                    <span className="ml-1 text-[11px] opacity-70">[{btn.key}]</span>
                  </span>
                  <span className="text-xs font-normal opacity-80">
                    {formatIntervalPreview(state.srs[currentCard.id], btn.rating)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Show Answer
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
