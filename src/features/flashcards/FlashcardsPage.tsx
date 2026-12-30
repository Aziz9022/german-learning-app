import {
  CheckCircle2,
  Layers,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { CollapsibleFilters } from '../../components/ui/CollapsibleFilters';
import { InfoPopover } from '../../components/ui/InfoPopover';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { formatIntervalPreview, isCardDue, reviewCardSm2, type SrsRating } from '../../lib/sm2';
import { speakGerman } from '../../lib/tts';
import { loadVocab } from '../../lib/vocabData';
import type { CefrLevel, VocabItem } from '../../types/content';

type DeckFilter = 'all' | 'due' | 'noun' | 'verb' | 'adjective' | 'compound' | 'phrase' | 'topic';

const DECK_OPTIONS: Array<{ id: DeckFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'due', label: 'Due Now' },
  { id: 'noun', label: 'Nouns' },
  { id: 'verb', label: 'Verbs' },
  { id: 'adjective', label: 'Adjectives' },
  { id: 'compound', label: 'Compound Words' },
  { id: 'phrase', label: 'Phrases & Idioms' },
  { id: 'topic', label: 'Topics' },
];

const NOUN_SUBCATEGORIES = ['All', 'People', 'Places', 'Things'] as const;

export function FlashcardsPage() {
  const { state, recordFlashcardReview } = useAppState();
  const [searchParams] = useSearchParams();

  const [vocab, setVocab] = useState<VocabItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [deck, setDeck] = useState<DeckFilter>(() => {
    const param = searchParams.get('deck');
    return DECK_OPTIONS.some((o) => o.id === param) ? (param as DeckFilter) : 'all';
  });
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>(() => {
    const param = searchParams.get('cefr');
    return CEFR_LEVELS.includes(param as CefrLevel) ? (param as CefrLevel) : 'all';
  });
  const [nounCategory, setNounCategory] = useState<string>('All');
  const [topicFilter, setTopicFilter] = useState<string>(() => searchParams.get('topic') ?? 'All');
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

  const topicSubcategories = useMemo(() => {
    const names = new Set<string>();
    for (const item of vocab) {
      if (item.category === 'topic' && item.tags[0]) {
        names.add(item.tags[0]);
      }
    }
    return ['All', ...[...names].sort((a, b) => a.localeCompare(b))];
  }, [vocab]);

  useEffect(() => {
    if (status !== 'ready') return;
    const filtered = vocab.filter((item) => {
      if (cefrFilter !== 'all' && item.cefr !== cefrFilter) return false;
      if (deck === 'due') return isCardDue(state.srs[item.id]);
      if (deck === 'topic') {
        if (item.category !== 'topic') return false;
        if (topicFilter !== 'All' && !item.tags.includes(topicFilter)) return false;
        return true;
      }
      if (deck === 'noun') {
        if (item.type !== 'noun') return false;
        if (nounCategory !== 'All' && item.category !== nounCategory) return false;
        return true;
      }
      if (deck !== 'all' && item.type !== deck) return false;
      return true;
    });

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vocab, status, deck, cefrFilter, nounCategory, topicFilter]);

  const currentCard = queue[index] ?? null;

  const handleResetFilters = () => {
    setDeck('all');
    setCefrFilter('all');
    setNounCategory('All');
    setTopicFilter('All');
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

  const activeFilterCount =
    (deck !== 'all' ? 1 : 0) +
    (cefrFilter !== 'all' ? 1 : 0) +
    (deck === 'noun' && nounCategory !== 'All' ? 1 : 0) +
    (deck === 'topic' && topicFilter !== 'All' ? 1 : 0);

  const activeDeckLabel = DECK_OPTIONS.find((o) => o.id === deck)?.label ?? 'All';
  const filterSummary = `${activeDeckLabel}${deck === 'topic' && topicFilter !== 'All' ? ` (${topicFilter})` : ''} · ${cefrFilter === 'all' ? 'All levels' : cefrFilter}`;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
            Flashcards
          </h1>
          <p className="mt-0.5 text-xs text-[var(--app-text-muted)] sm:text-sm">
            SM-2 spaced repetition · Press{' '}
            <kbd className="rounded bg-[var(--app-surface-alt)] px-1.5 py-0.5 text-xs">Space</kbd>{' '}
            to flip
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          {status === 'ready' && (
            <>
              <span className="rounded-full bg-[var(--app-accent-soft)] px-3 py-1 text-[var(--app-accent-text)]">
                Due: {dueCount}
              </span>
              <span className="rounded-full bg-[var(--app-warm-soft)] px-3 py-1 text-[var(--app-text)]">
                Session: {sessionReviewed}
              </span>
            </>
          )}
          <InfoPopover buttonLabel="Guide" title="Flashcard Shortcuts & Colors">
            <ul className="space-y-2 text-xs text-[var(--app-text-muted)]">
              <li>
                <strong className="text-[var(--app-text)]">Space / Enter:</strong> Flip card
              </li>
              <li>
                <strong className="text-[var(--app-text)]">Keys 1–4:</strong> Rate Again / Hard /
                Good / Easy after flipping
              </li>
              <li className="pt-1 font-semibold text-[var(--app-text)]">Article Badges:</li>
              <li className="flex flex-wrap gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 font-bold ${getArticleBadgeClasses('der')}`}>
                  der · maskulin
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 font-bold ${getArticleBadgeClasses('die')}`}>
                  die · feminin / Pl.
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 font-bold ${getArticleBadgeClasses('das')}`}>
                  das · neutral
                </span>
              </li>
            </ul>
          </InfoPopover>
        </div>
      </header>

      {/* Collapsible Deck & CEFR Filters */}
      <CollapsibleFilters
        label="Deck & Level Filters"
        summary={filterSummary}
        activeCount={activeFilterCount}
        onReset={handleResetFilters}
      >
        <div role="group" aria-label="Deck filters" className="flex flex-wrap gap-1.5">
          {DECK_OPTIONS.map((opt) => {
            const active = deck === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDeck(opt.id)}
                aria-pressed={active}
                className={[
                  'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)] hover:opacity-90',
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
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'bg-[var(--app-surface-alt)] text-[var(--app-text-muted)]',
                ].join(' ')}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {deck === 'topic' && topicSubcategories.length > 1 && (
          <div role="group" aria-label="Topic categories" className="flex flex-wrap gap-1.5">
            {topicSubcategories.map((topicName) => (
              <button
                key={topicName}
                type="button"
                onClick={() => setTopicFilter(topicName)}
                aria-pressed={topicFilter === topicName}
                className={[
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                  topicFilter === topicName
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'bg-[var(--app-surface-alt)] text-[var(--app-text-muted)]',
                ].join(' ')}
              >
                {topicName}
              </button>
            ))}
          </div>
        )}

        <div role="group" aria-label="CEFR level filters" className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[var(--app-text-muted)]">Level:</span>
          <button
            type="button"
            onClick={() => setCefrFilter('all')}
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
              onClick={() => setCefrFilter(lvl)}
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

      {status === 'loading' && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-12 text-center text-sm text-[var(--app-text-muted)]">
          Loading flashcards...
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--die-border)] bg-[var(--die-bg)] p-6 text-center text-[var(--die-text)]"
        >
          <p className="text-sm font-semibold">{errorMsg ?? 'Could not load vocabulary deck.'}</p>
          <button
            type="button"
            onClick={fetchDeckData}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {status === 'ready' && queue.length === 0 && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center shadow-xs">
          <Layers className="mx-auto h-10 w-10 text-[var(--app-text-muted)]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[var(--app-text)]">
            No cards match this filter
          </h2>
          <p className="mt-1 text-sm text-[var(--app-text-muted)]">
            {deck === 'due'
              ? 'You are all caught up on due reviews! Switch to All cards or reset filters.'
              : 'Try clearing your category or CEFR filter to view available cards.'}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset filters
          </button>
        </div>
      )}

      {status === 'ready' && queue.length > 0 && !currentCard && (
        <div className="rounded-2xl border border-[var(--das-border)] bg-[var(--das-bg)] p-10 text-center text-[var(--das-text)] shadow-xs">
          <CheckCircle2 className="mx-auto h-10 w-10" aria-hidden="true" />
          <h2 className="mt-3 text-xl font-bold">Deck Complete!</h2>
          <p className="mt-1 text-sm">
            You reviewed {sessionReviewed} {sessionReviewed === 1 ? 'card' : 'cards'} in this session.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIndex(0);
                setFlipped(false);
                setSessionReviewed(0);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Review Deck Again
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--app-text)]"
            >
              Reset filters
            </button>
          </div>
        </div>
      )}

      {/* Active Study Focus Card */}
      {status === 'ready' && currentCard && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--app-text-muted)]">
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
            className="min-h-[290px] cursor-pointer rounded-3xl border border-[var(--app-border)] bg-[var(--app-surface)] p-7 shadow-sm transition-all hover:border-[var(--app-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-accent)] sm:p-9"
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
                <span className="rounded-full bg-[var(--app-surface-alt)] px-3 py-1 text-xs font-semibold capitalize text-[var(--app-text-muted)]">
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] transition-opacity hover:opacity-85"
              >
                <Volume2 className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
                Speak
              </button>
            </div>

            <div className="mt-8 text-center">
              <p className="text-3xl font-bold tracking-tight text-[var(--app-text)] sm:text-4xl">
                {currentCard.article ? `${currentCard.article} ` : ''}
                {currentCard.german}
              </p>

              {!flipped ? (
                <p className="mt-10 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--app-text-muted)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Click card or press Space to reveal meaning &amp; example
                </p>
              ) : (
                <div className="mt-6 space-y-4 border-t border-[var(--app-border)] pt-6 text-left">
                  <p className="text-center text-xl font-semibold text-[var(--app-accent-text)]">
                    {currentCard.english}
                  </p>
                  <div className="rounded-2xl bg-[var(--app-surface-alt)] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[var(--app-text)]">
                          {currentCard.exampleDe}
                        </p>
                        <p className="mt-1 text-xs text-[var(--app-text-muted)]">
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
                        className="shrink-0 rounded-lg p-1.5 text-[var(--app-text-muted)] hover:bg-[var(--app-surface)] hover:text-[var(--app-accent-text)]"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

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
                    cls: 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]',
                  },
                  {
                    rating: 'hard',
                    label: 'Hard',
                    key: '2',
                    cls: 'border-[var(--app-border)] bg-[var(--app-warm-soft)] text-[var(--app-text)]',
                  },
                  {
                    rating: 'good',
                    label: 'Good',
                    key: '3',
                    cls: 'border-[var(--app-border)] bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]',
                  },
                  {
                    rating: 'easy',
                    label: 'Easy',
                    key: '4',
                    cls: 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]',
                  },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.rating}
                  type="button"
                  onClick={() => handleRate(btn.rating)}
                  className={`flex flex-col items-center rounded-xl border px-3 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${btn.cls}`}
                >
                  <span>
                    {btn.label} <span className="ml-1 text-[11px] opacity-70">[{btn.key}]</span>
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
                className="rounded-xl bg-[var(--app-accent)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--app-accent-hover)]"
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
