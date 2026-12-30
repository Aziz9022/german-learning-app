import {
  CheckCircle2,
  Flame,
  Layers,
  Lightbulb,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Target,
  Undo2,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type TouchEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { CollapsibleFilters } from '../../components/ui/CollapsibleFilters';
import { InfoPopover } from '../../components/ui/InfoPopover';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import {
  buildCardHint,
  buildFlashcardQueue,
  evaluateTypedFlashcardAnswer,
  resolveCardDirection,
  type DeckFilter,
  type SprintSize,
  type StudyDirection,
  type StudyMode,
  type TypedAnswerResult,
} from '../../lib/flashcardHelpers';
import {
  formatIntervalPreview,
  isCardDueReview,
  isTrickyCard,
  reviewCardSm2,
  type SrsRating,
} from '../../lib/sm2';
import { getUtcDateKey } from '../../lib/storage';
import { speakGerman } from '../../lib/tts';
import { loadVocab } from '../../lib/vocabData';
import type { SrsCardState, UserStats } from '../../types/appState';
import type { Article, CefrLevel, VocabItem } from '../../types/content';

const DECK_OPTIONS: Array<{ id: DeckFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'due', label: 'Due Now' },
  { id: 'practice_ahead', label: 'Practice Ahead' },
  { id: 'starred', label: 'Starred' },
  { id: 'tricky', label: 'Tricky Words' },
  { id: 'noun', label: 'Nouns' },
  { id: 'verb', label: 'Verbs' },
  { id: 'adjective', label: 'Adjectives' },
  { id: 'compound', label: 'Compound Words' },
  { id: 'phrase', label: 'Phrases & Idioms' },
  { id: 'topic', label: 'Topics' },
];

const NOUN_SUBCATEGORIES = ['All', 'People', 'Places', 'Things'] as const;
const SPRINT_OPTIONS: Array<{ id: SprintSize; label: string }> = [
  { id: 10, label: '10' },
  { id: 20, label: '20' },
  { id: 50, label: '50' },
  { id: 'all', label: 'All Due' },
];
const UMLAUT_CHARS = ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'] as const;

interface UndoSnapshot {
  cardId: string;
  cardGerman: string;
  prevIndex: number;
  prevCardState: SrsCardState | undefined;
  prevStats: UserStats;
  prevReviewedIds: string[];
  prevSessionReviewed: number;
  prevSessionCorrect: number;
  prevMissedIds: string[];
}

export function FlashcardsPage() {
  const {
    state,
    recordFlashcardReview,
    undoFlashcardReview,
    toggleStarVocab,
    reshuffleFlashcards,
  } = useAppState();
  const [searchParams] = useSearchParams();

  const [baseVocab, setBaseVocab] = useState<VocabItem[]>([]);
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

  // Study mode & active recall controls
  const [studyMode, setStudyMode] = useState<StudyMode>('flip');
  const [direction, setDirection] = useState<StudyDirection>('de-to-en');
  const [sprintSize, setSprintSize] = useState<SprintSize>(20);
  const [shuffle, setShuffle] = useState<boolean>(true);
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(false);

  // Active sprint state
  const [queue, setQueue] = useState<VocabItem[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [articleGuess, setArticleGuess] = useState<Exclude<Article, null> | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [typedResult, setTypedResult] = useState<TypedAnswerResult | null>(null);

  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [missedCards, setMissedCards] = useState<VocabItem[]>([]);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const [sprintCycle, setSprintCycle] = useState(0);

  const typeInputRef = useRef<HTMLInputElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const fetchDeckData = useCallback(() => {
    setStatus('loading');
    setErrorMsg(null);
    loadVocab()
      .then((data) => {
        setBaseVocab(data);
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

  const vocab = useMemo(() => {
    const existingIds = new Set(baseVocab.map((v) => v.id));
    const extras = (state.customVocab ?? []).filter((v) => !existingIds.has(v.id));
    return [...extras, ...baseVocab];
  }, [baseVocab, state.customVocab]);

  const todayKey = getUtcDateKey();
  const reviewedTodayIds = useMemo(
    () => (state.flashcardSession.dateUtc === todayKey ? state.flashcardSession.reviewedIds : []),
    [state.flashcardSession.dateUtc, state.flashcardSession.reviewedIds, todayKey],
  );

  const deckCounts = useMemo(() => {
    let dueReview = 0;
    let tricky = 0;
    for (const item of vocab) {
      const card = state.srs[item.id];
      if (isCardDueReview(card) && !reviewedTodayIds.includes(item.id)) dueReview += 1;
      if (isTrickyCard(card)) tricky += 1;
    }
    return {
      dueReview,
      starred: state.starredVocabIds.length,
      tricky,
    };
  }, [vocab, state.srs, state.starredVocabIds.length, reviewedTodayIds]);

  const topicSubcategories = useMemo(() => {
    const names = new Set<string>();
    for (const item of vocab) {
      if (item.category === 'topic' && item.tags[0]) {
        names.add(item.tags[0]);
      }
    }
    return ['All', ...[...names].sort((a, b) => a.localeCompare(b))];
  }, [vocab]);

  // Build sprint queue only when vocab, filters, shuffle setting, sprintSize, or sprintCycle change
  useEffect(() => {
    if (status !== 'ready') return;
    const ordered = buildFlashcardQueue(vocab, {
      srs: state.srs,
      starredIds: state.starredVocabIds,
      reviewedTodayIds,
      deck,
      cefrFilter,
      nounCategory,
      topicFilter,
      shuffle,
      shuffleSeed: state.flashcardSession.shuffleSeed,
    });

    const sliced = sprintSize === 'all' ? ordered : ordered.slice(0, sprintSize);
    setQueue(sliced);
    setIndex(0);
    setFlipped(false);
    setHintShown(false);
    setArticleGuess(null);
    setTypedInput('');
    setTypedResult(null);
    setSessionReviewed(0);
    setSessionCorrect(0);
    setMissedCards([]);
    setUndoSnapshot(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    vocab,
    status,
    deck,
    cefrFilter,
    nounCategory,
    topicFilter,
    shuffle,
    state.flashcardSession.shuffleSeed,
    sprintSize,
    sprintCycle,
  ]);

  const currentCard = queue[index] ?? null;
  const resolvedDirection = currentCard
    ? resolveCardDirection(currentCard.id, direction)
    : 'de-to-en';
  const isRevealed = studyMode === 'flip' ? flipped : Boolean(typedResult);
  const isStarred = currentCard ? state.starredVocabIds.includes(currentCard.id) : false;
  const isTricky = currentCard ? isTrickyCard(state.srs[currentCard.id]) : false;

  const speakCurrentCard = useCallback(
    (card: VocabItem) => {
      const spokenText = card.article ? `${card.article} ${card.german}` : card.german;
      speakGerman(spokenText, state.settings);
    },
    [state.settings],
  );

  // Auto-play audio when card enters (DE->EN) or reveals (EN->DE)
  useEffect(() => {
    if (!autoPlayAudio || !currentCard || status !== 'ready') return;
    if (resolvedDirection === 'de-to-en' && !isRevealed) {
      speakCurrentCard(currentCard);
    } else if (resolvedDirection === 'en-to-de' && isRevealed) {
      speakCurrentCard(currentCard);
    }
  }, [autoPlayAudio, currentCard, resolvedDirection, isRevealed, status, speakCurrentCard]);

  const resetCardInteractionState = () => {
    setFlipped(false);
    setHintShown(false);
    setArticleGuess(null);
    setTypedInput('');
    setTypedResult(null);
  };

  const handleResetFilters = () => {
    setDeck('all');
    setCefrFilter('all');
    setNounCategory('All');
    setTopicFilter('All');
    setSprintCycle((c) => c + 1);
  };

  const handleRate = useCallback(
    (rating: SrsRating) => {
      if (!currentCard) return;

      const snapshot: UndoSnapshot = {
        cardId: currentCard.id,
        cardGerman: currentCard.german,
        prevIndex: index,
        prevCardState: state.srs[currentCard.id],
        prevStats: state.stats,
        prevReviewedIds: reviewedTodayIds,
        prevSessionReviewed: sessionReviewed,
        prevSessionCorrect: sessionCorrect,
        prevMissedIds: missedCards.map((m) => m.id),
      };
      setUndoSnapshot(snapshot);

      const nextCardState = reviewCardSm2(state.srs[currentCard.id], rating);
      recordFlashcardReview(currentCard.id, nextCardState);
      setSessionReviewed((c) => c + 1);

      if (rating === 'again') {
        setMissedCards((prev) =>
          prev.some((m) => m.id === currentCard.id) ? prev : [...prev, currentCard],
        );
      } else {
        setSessionCorrect((c) => c + 1);
      }

      resetCardInteractionState();
      setIndex((i) => i + 1);
    },
    [
      currentCard,
      index,
      state.srs,
      state.stats,
      reviewedTodayIds,
      sessionReviewed,
      sessionCorrect,
      missedCards,
      recordFlashcardReview,
    ],
  );

  const handleUndo = useCallback(() => {
    if (!undoSnapshot) return;
    undoFlashcardReview(
      undoSnapshot.cardId,
      undoSnapshot.prevCardState,
      undoSnapshot.prevStats,
      undoSnapshot.prevReviewedIds,
    );
    setIndex(undoSnapshot.prevIndex);
    setSessionReviewed(undoSnapshot.prevSessionReviewed);
    setSessionCorrect(undoSnapshot.prevSessionCorrect);
    setMissedCards((prev) => prev.filter((m) => undoSnapshot.prevMissedIds.includes(m.id)));
    resetCardInteractionState();
    setFlipped(true);
    setUndoSnapshot(null);
  }, [undoSnapshot, undoFlashcardReview]);

  const handleStartMissedReview = () => {
    if (missedCards.length === 0) return;
    setQueue([...missedCards]);
    setIndex(0);
    setSessionReviewed(0);
    setSessionCorrect(0);
    setMissedCards([]);
    setUndoSnapshot(null);
    resetCardInteractionState();
  };

  const handleTypedSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!currentCard || !typedInput.trim() || typedResult) return;
    const res = evaluateTypedFlashcardAnswer(typedInput, currentCard, resolvedDirection);
    setTypedResult(res);
  };

  const insertUmlautChar = (char: string) => {
    const input = typeInputRef.current;
    if (!input) {
      setTypedInput((prev) => prev + char);
      return;
    }
    const start = input.selectionStart ?? typedInput.length;
    const end = input.selectionEnd ?? typedInput.length;
    const nextVal = typedInput.slice(0, start) + char + typedInput.slice(end);
    setTypedInput(nextVal);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + char.length, start + char.length);
    });
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && undoSnapshot) {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (isTyping) return;

      if (e.key.toLowerCase() === 'u' && undoSnapshot) {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (!currentCard) return;

      if (e.key === ' ' && studyMode === 'flip') {
        e.preventDefault();
        setFlipped((f) => !f);
        return;
      }

      if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        speakCurrentCard(currentCard);
        return;
      }

      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        toggleStarVocab(currentCard.id);
        return;
      }

      if (isRevealed) {
        if (e.key === '1') handleRate('again');
        else if (e.key === '2') handleRate('hard');
        else if (e.key === '3') handleRate('good');
        else if (e.key === '4') handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentCard,
    studyMode,
    isRevealed,
    undoSnapshot,
    handleRate,
    handleUndo,
    speakCurrentCard,
    toggleStarVocab,
  ]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.changedTouches[0];
    if (t) {
      touchStartRef.current = { x: t.clientX, y: t.clientY };
    }
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches[0];
    if (!start || !t || !currentCard) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dy) > 50) return;

    if (!isRevealed && studyMode === 'flip') {
      setFlipped(true);
      return;
    }
    if (isRevealed) {
      handleRate(dx > 0 ? 'good' : 'again');
    }
  };

  const activeFilterCount =
    (deck !== 'all' ? 1 : 0) +
    (cefrFilter !== 'all' ? 1 : 0) +
    (deck === 'noun' && nounCategory !== 'All' ? 1 : 0) +
    (deck === 'topic' && topicFilter !== 'All' ? 1 : 0) +
    (studyMode !== 'flip' ? 1 : 0) +
    (direction !== 'de-to-en' ? 1 : 0) +
    (sprintSize !== 20 ? 1 : 0) +
    (!shuffle ? 1 : 0) +
    (autoPlayAudio ? 1 : 0);

  const activeDeckLabel = DECK_OPTIONS.find((o) => o.id === deck)?.label ?? 'All';
  const filterSummary = `${activeDeckLabel} · ${studyMode === 'flip' ? 'Flip' : 'Type'} · ${direction.toUpperCase()}`;

  const progressPct =
    queue.length > 0 ? Math.min(100, Math.round((Math.min(index, queue.length) / queue.length) * 100)) : 0;
  const accuracyPct =
    sessionReviewed > 0 ? Math.round((sessionCorrect / sessionReviewed) * 100) : 100;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
            Flashcards
          </h1>
          <p className="mt-0.5 text-xs text-[var(--app-text-muted)] sm:text-sm">
            Smart SM-2 spaced repetition · {reviewedTodayIds.length} reviewed today
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          {status === 'ready' && (
            <>
              <span className="rounded-full bg-[var(--app-accent-soft)] px-3 py-1 text-[var(--app-accent-text)]">
                Due: {deckCounts.dueReview}
              </span>
              {deckCounts.starred > 0 && (
                <span className="rounded-full bg-[var(--app-warm-soft)] px-3 py-1 text-[var(--app-text)]">
                  Starred: {deckCounts.starred}
                </span>
              )}
              {deckCounts.tricky > 0 && (
                <span className="rounded-full border border-[var(--die-border)] bg-[var(--die-bg)] px-2.5 py-1 text-[var(--die-text)]">
                  Tricky: {deckCounts.tricky}
                </span>
              )}
            </>
          )}

          <InfoPopover buttonLabel="Guide" title="Shortcuts & Gestures">
            <ul className="space-y-1.5 text-xs text-[var(--app-text-muted)]">
              <li>
                <strong className="text-[var(--app-text)]">Space / Enter:</strong> Flip card
              </li>
              <li>
                <strong className="text-[var(--app-text)]">Keys 1–4:</strong> Rate Again / Hard /
                Good / Easy
              </li>
              <li>
                <strong className="text-[var(--app-text)]">A:</strong> Play German audio
              </li>
              <li>
                <strong className="text-[var(--app-text)]">S:</strong> Star / unstar card
              </li>
              <li>
                <strong className="text-[var(--app-text)]">U or Ctrl+Z:</strong> Undo last rating
              </li>
              <li>
                <strong className="text-[var(--app-text)]">Mobile Swipe:</strong> Swipe right = Good,
                swipe left = Again
              </li>
              <li className="pt-1 font-semibold text-[var(--app-text)]">Article Badges:</li>
              <li className="flex flex-wrap gap-1.5">
                <span className={`rounded-full border px-2 py-0.5 font-bold ${getArticleBadgeClasses('der')}`}>
                  der
                </span>
                <span className={`rounded-full border px-2 py-0.5 font-bold ${getArticleBadgeClasses('die')}`}>
                  die
                </span>
                <span className={`rounded-full border px-2 py-0.5 font-bold ${getArticleBadgeClasses('das')}`}>
                  das
                </span>
              </li>
            </ul>
          </InfoPopover>
        </div>
      </header>

      {/* Collapsible Study Options & Deck Filters */}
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

        {/* Active Recall Modes, Direction, Sprint Size & Audio */}
        <div className="grid gap-3 border-t border-[var(--app-border)] pt-3 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--app-text-muted)]">
              Study Mode
            </span>
            <div role="group" aria-label="Study mode" className="flex gap-1.5">
              {(
                [
                  { id: 'flip', label: 'Flip' },
                  { id: 'type', label: 'Type-the-Answer' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setStudyMode(m.id);
                    resetCardInteractionState();
                  }}
                  aria-pressed={studyMode === m.id}
                  className={[
                    'rounded-lg px-2.5 py-1 text-xs font-semibold',
                    studyMode === m.id
                      ? 'bg-[var(--app-accent)] text-white'
                      : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                  ].join(' ')}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--app-text-muted)]">
              Direction
            </span>
            <div role="group" aria-label="Card direction" className="flex gap-1.5">
              {(
                [
                  { id: 'de-to-en', label: 'DE → EN' },
                  { id: 'en-to-de', label: 'EN → DE' },
                  { id: 'mixed', label: 'Mixed' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setDirection(d.id);
                    resetCardInteractionState();
                  }}
                  aria-pressed={direction === d.id}
                  className={[
                    'rounded-lg px-2.5 py-1 text-xs font-semibold',
                    direction === d.id
                      ? 'bg-[var(--app-accent)] text-white'
                      : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                  ].join(' ')}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--app-text-muted)]">
              Sprint Size
            </span>
            <div role="group" aria-label="Sprint size" className="flex gap-1.5">
              {SPRINT_OPTIONS.map((sp) => (
                <button
                  key={String(sp.id)}
                  type="button"
                  onClick={() => setSprintSize(sp.id)}
                  aria-pressed={sprintSize === sp.id}
                  className={[
                    'rounded-lg px-2.5 py-1 text-xs font-semibold',
                    sprintSize === sp.id
                      ? 'bg-[var(--app-accent)] text-white'
                      : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                  ].join(' ')}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <button
              type="button"
              onClick={() => setShuffle((s) => !s)}
              aria-pressed={shuffle}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold',
                shuffle
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]'
                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
              ].join(' ')}
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              Shuffle {shuffle ? 'On' : 'Off'}
            </button>

            {shuffle && (
              <button
                type="button"
                onClick={reshuffleFlashcards}
                className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
              >
                New Order
              </button>
            )}

            <button
              type="button"
              onClick={() => setAutoPlayAudio((a) => !a)}
              aria-pressed={autoPlayAudio}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold',
                autoPlayAudio
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]'
                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
              ].join(' ')}
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Auto Audio {autoPlayAudio ? 'On' : 'Off'}
            </button>
          </div>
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
            {deck === 'due' || (deck === 'all' && reviewedTodayIds.length > 0)
              ? 'You finished all due & unseen cards for this filter today! Try Practice Ahead or reset filters.'
              : 'Try clearing your category or CEFR filter to view available cards.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            {deck !== 'practice_ahead' && (
              <button
                type="button"
                onClick={() => setDeck('practice_ahead')}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-2.5 text-sm font-semibold text-[var(--app-text)]"
              >
                Practice Ahead
              </button>
            )}
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset filters
            </button>
          </div>
        </div>
      )}

      {/* Sprint Complete Summary */}
      {status === 'ready' && queue.length > 0 && !currentCard && (
        <div className="space-y-5 rounded-2xl border border-[var(--das-border)] bg-[var(--das-bg)] p-8 text-center text-[var(--das-text)] shadow-xs">
          <CheckCircle2 className="mx-auto h-10 w-10" aria-hidden="true" />
          <div>
            <h2 className="text-xl font-bold">Sprint Complete!</h2>
            <p className="mt-1 text-sm opacity-90">
              Great focus—here is your session summary.
            </p>
          </div>

          <div className="mx-auto grid max-w-md grid-cols-3 gap-3 text-left">
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 text-[var(--app-text)]">
              <span className="text-[11px] font-semibold uppercase text-[var(--app-text-muted)]">
                Reviewed
              </span>
              <p className="mt-1 text-lg font-bold">{sessionReviewed}</p>
            </div>
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 text-[var(--app-text)]">
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase text-[var(--app-text-muted)]">
                <Target className="h-3 w-3" aria-hidden="true" />
                Accuracy
              </span>
              <p className="mt-1 text-lg font-bold">{accuracyPct}%</p>
            </div>
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 text-[var(--app-text)]">
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase text-[var(--app-text-muted)]">
                <Flame className="h-3 w-3 text-[var(--app-warm)]" aria-hidden="true" />
                Streak
              </span>
              <p className="mt-1 text-lg font-bold">{state.stats.streakDays}d</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {missedCards.length > 0 && (
              <button
                type="button"
                onClick={handleStartMissedReview}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--die-text)]"
              >
                Review Missed Cards ({missedCards.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSprintCycle((c) => c + 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Next Sprint
            </button>
            {undoSnapshot && (
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--app-text)]"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
                Undo Last
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Study Focus Card */}
      {status === 'ready' && currentCard && (
        <div className="space-y-4">
          {/* Sprint Progress & Undo Row */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--app-text-muted)]">
              <span>
                Card {index + 1} of {queue.length} · {currentCard.category}
              </span>
              <div className="flex items-center gap-2">
                {undoSnapshot && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:border-[var(--app-accent)]"
                  >
                    <Undo2 className="h-3 w-3" aria-hidden="true" />
                    Undo ({undoSnapshot.cardGerman})
                  </button>
                )}
                <span>{isRevealed ? 'Back (Answer)' : 'Front (Prompt)'}</span>
              </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--app-surface-alt)]">
              <div
                className="h-full rounded-full bg-[var(--app-accent)] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div
            role={studyMode === 'flip' ? 'button' : undefined}
            tabIndex={studyMode === 'flip' ? 0 : undefined}
            aria-pressed={studyMode === 'flip' ? flipped : undefined}
            aria-label={
              studyMode === 'flip'
                ? flipped
                  ? `Flashcard back for ${currentCard.german}. Press Space to flip.`
                  : `Flashcard front for ${currentCard.german}. Press Space to reveal translation.`
                : undefined
            }
            onClick={() => {
              if (studyMode === 'flip') setFlipped((f) => !f);
            }}
            onKeyDown={(e) => {
              if (studyMode === 'flip' && (e.key === ' ' || e.key === 'Enter')) {
                e.preventDefault();
                e.stopPropagation();
                setFlipped((f) => !f);
              }
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={[
              'min-h-[300px] rounded-3xl border border-[var(--app-border)] bg-[var(--app-surface)] p-7 shadow-sm transition-all sm:p-9',
              studyMode === 'flip'
                ? 'cursor-pointer hover:border-[var(--app-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-accent)]'
                : '',
            ].join(' ')}
          >
            {/* Card Metadata & Quick Actions */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {currentCard.article && (resolvedDirection === 'de-to-en' || isRevealed) && (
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
                {isTricky && (
                  <span className="rounded-full border border-[var(--die-border)] bg-[var(--die-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--die-text)]">
                    Tricky
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label={isStarred ? `Unstar ${currentCard.german}` : `Star ${currentCard.german}`}
                  aria-pressed={isStarred}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleStarVocab(currentCard.id);
                  }}
                  className={[
                    'rounded-xl border p-2 transition-colors',
                    isStarred
                      ? 'border-[var(--app-warm)] bg-[var(--app-warm-soft)] text-[var(--app-warm)]'
                      : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text-muted)] hover:text-[var(--app-text)]',
                  ].join(' ')}
                >
                  <Star
                    className={`h-4 w-4 ${isStarred ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  aria-label={`Speak ${currentCard.german}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    speakCurrentCard(currentCard);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] transition-opacity hover:opacity-85"
                >
                  <Volume2 className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
                  Speak
                </button>
              </div>
            </div>

            {/* Prompt Area */}
            <div className="mt-7 text-center">
              <p className="text-3xl font-bold tracking-tight text-[var(--app-text)] sm:text-4xl">
                {resolvedDirection === 'de-to-en'
                  ? `${currentCard.article ? `${currentCard.article} ` : ''}${currentCard.german}`
                  : currentCard.english}
              </p>

              {/* Optional Hint on Front */}
              {!isRevealed && (
                <div className="mt-4 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHintShown((h) => !h);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-warm)] hover:underline"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    {hintShown ? 'Hide Hint' : 'Show Hint'}
                  </button>
                  {hintShown && (
                    <span className="rounded-lg bg-[var(--app-warm-soft)] px-3 py-1 text-xs font-medium text-[var(--app-text)]">
                      {buildCardHint(currentCard, resolvedDirection)}
                    </span>
                  )}
                </div>
              )}

              {/* Article-First Quick Challenge for Nouns in Flip Mode */}
              {studyMode === 'flip' && !flipped && currentCard.article && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-5 flex flex-col items-center gap-2"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--app-text-muted)]">
                    Article Check
                  </span>
                  <div className="flex gap-2">
                    {(['der', 'die', 'das'] as const).map((art) => {
                      const picked = articleGuess === art;
                      const isRight = art === currentCard.article;
                      let cls =
                        'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)] hover:border-[var(--app-accent)]';
                      if (articleGuess) {
                        if (isRight) {
                          cls = 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]';
                        } else if (picked) {
                          cls = 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]';
                        }
                      }
                      return (
                        <button
                          key={art}
                          type="button"
                          onClick={() => setArticleGuess(art)}
                          className={`rounded-lg border px-3 py-1 text-xs font-bold ${cls}`}
                        >
                          {art}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Type-the-Answer Mode Input + Umlaut Toolbar */}
              {studyMode === 'type' && !typedResult && (
                <form
                  onSubmit={handleTypedSubmit}
                  className="mx-auto mt-6 max-w-md space-y-2.5 text-left"
                >
                  <div className="flex gap-2">
                    <input
                      ref={typeInputRef}
                      type="text"
                      aria-label="Type your answer"
                      value={typedInput}
                      onChange={(e) => setTypedInput(e.target.value)}
                      placeholder={
                        resolvedDirection === 'en-to-de'
                          ? 'Type the German word (with article if noun)...'
                          : 'Type the English meaning...'
                      }
                      className="flex-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!typedInput.trim()}
                      className="rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)] disabled:opacity-50"
                    >
                      Check
                    </button>
                  </div>

                  {/* Umlaut / ß Toolbar */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {UMLAUT_CHARS.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => insertUmlautChar(ch)}
                        className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1 text-xs font-bold text-[var(--app-text)] hover:border-[var(--app-accent)]"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </form>
              )}

              {studyMode === 'flip' && !flipped && (
                <p className="mt-8 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--app-text-muted)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Click card or press Space to reveal meaning &amp; example
                </p>
              )}

              {/* Revealed Answer / Example */}
              {isRevealed && (
                <div className="mt-6 space-y-4 border-t border-[var(--app-border)] pt-6 text-left">
                  {typedResult && (
                    <div
                      className={[
                        'flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold',
                        typedResult.isCorrect
                          ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]'
                          : 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]',
                      ].join(' ')}
                    >
                      {typedResult.isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <div>
                        <p>
                          {typedResult.isCorrect
                            ? 'Richtig!'
                            : `You typed "${typedInput.trim()}" — Expected: ${typedResult.expectedDisplay}`}
                        </p>
                        {typedResult.note && <p className="mt-0.5 opacity-90">{typedResult.note}</p>}
                      </div>
                    </div>
                  )}

                  <p className="text-center text-xl font-semibold text-[var(--app-accent-text)]">
                    {resolvedDirection === 'de-to-en'
                      ? currentCard.english
                      : `${currentCard.article ? `${currentCard.article} ` : ''}${currentCard.german}`}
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

          {/* SM-2 Rating Controls with Live Interval Previews */}
          {isRevealed ? (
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
                    {btn.label} ({formatIntervalPreview(state.srs[currentCard.id], btn.rating)})
                  </span>
                  <span className="mt-0.5 text-[11px] opacity-80">Key {btn.key}</span>
                </button>
              ))}
            </div>
          ) : (
            studyMode === 'flip' && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="rounded-xl bg-[var(--app-accent)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--app-accent-hover)]"
                >
                  Show Answer
                </button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
