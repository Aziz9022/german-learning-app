import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  Languages,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { getCefrBadgeClasses } from '../../lib/cefrStyle';
import { loadGeminiApiKey } from '../../lib/storage';
import {
  fetchSmartParagraphGlosses,
  translateEnglishParagraphToGerman,
} from '../../lib/storyData';
import {
  getStoryAiGlosses,
  saveLocalStory,
  saveParagraphAiGlosses,
} from '../../lib/storyDb';
import {
  cleanWordToken,
  resolveWordGloss,
  tokenizeSentenceForInterlinear,
  type ResolvedWordGloss,
} from '../../lib/storyGloss';
import { speakGerman, stopSpeaking } from '../../lib/tts';
import type { VocabItem } from '../../types/content';
import type {
  StoryDetail,
  StoryReadingProgress,
  WordGlossMode,
} from '../../types/stories';

type StorySpeed = 0.8 | 1.0 | 1.2;
const SPEED_OPTIONS: StorySpeed[] = [0.8, 1.0, 1.2];

interface SelectedWordState {
  word: string;
  resolved: ResolvedWordGloss;
}

interface StoryReaderProps {
  story: StoryDetail;
  vocabIndex: Map<string, VocabItem>;
  progress?: StoryReadingProgress;
  onUpdateProgress: (next: StoryReadingProgress) => void;
  onStoryUpdated?: (updated: StoryDetail) => void;
  onDeleteLocalStory?: (storyId: string) => void;
}

export function StoryReader({
  story,
  vocabIndex,
  progress,
  onUpdateProgress,
  onStoryUpdated,
  onDeleteLocalStory,
}: StoryReaderProps) {
  const { state, toggleStarVocab, saveCustomFlashcard } = useAppState();
  const hasApiKey = Boolean(loadGeminiApiKey());
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

  const [wordGlossMode, setWordGlossMode] = useState<WordGlossMode>('tap');
  const [smartGlossEnabled, setSmartGlossEnabled] = useState<boolean>(
    () => hasApiKey && isOnline,
  );
  const [aiParagraphGlosses, setAiParagraphGlosses] = useState<
    Record<string, Record<string, string>>
  >({});
  const [glossingParagraphIds, setGlossingParagraphIds] = useState<Record<string, boolean>>({});
  const [translatingParagraphIds, setTranslatingParagraphIds] = useState<Record<string, boolean>>(
    {},
  );
  const [translationError, setTranslationError] = useState<string | null>(null);

  const [revealedParagraphEn, setRevealedParagraphEn] = useState<Record<string, boolean>>({});
  const [activeSentence, setActiveSentence] = useState<{ pIdx: number; sIdx: number } | null>(null);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [storySpeed, setStorySpeed] = useState<StorySpeed>(1.0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const [selectedWord, setSelectedWord] = useState<SelectedWordState | null>(null);
  const [selectionText, setSelectionText] = useState<string>('');
  const [showKeyVocab, setShowKeyVocab] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;
  const playbackSessionRef = useRef(0);
  const inFlightGlossRef = useRef<Set<string>>(new Set());
  const inFlightTranslateRef = useRef<Set<string>>(new Set());
  const paragraphNodesRef = useRef<Record<string, HTMLElement | null>>({});

  const isBeginnerAudioTier = story.cefr === 'A1' || story.cefr === 'A2';

  // Reset transient state and load cached Smart Glosses from IndexedDB on story switch
  useEffect(() => {
    playbackSessionRef.current += 1;
    stopSpeaking();
    setActiveSentence(null);
    setIsPlayingAudio(false);
    setSelectedWord(null);
    setSelectionText('');
    setRevealedParagraphEn({});
    setQuizAnswers({});
    setSavedNotice(null);
    setTranslationError(null);
    setAiParagraphGlosses({});

    let cancelled = false;
    getStoryAiGlosses(story.id)
      .then((cached) => {
        if (!cancelled) setAiParagraphGlosses(cached);
      })
      .catch(() => {
        // Ignore IDB read issues cleanly
      });
    return () => {
      cancelled = true;
    };
  }, [story.id]);

  useEffect(() => {
    return () => {
      playbackSessionRef.current += 1;
      stopSpeaking();
    };
  }, []);

  const ensureParagraphSmartGloss = useCallback(
    async (paragraphId: string, sentences: string[]) => {
      const apiKey = loadGeminiApiKey();
      if (!smartGlossEnabled || !apiKey || sentences.length === 0) return;
      if (aiParagraphGlosses[paragraphId]) return;
      const cacheKey = `${story.id}::${paragraphId}`;
      if (inFlightGlossRef.current.has(cacheKey)) return;

      inFlightGlossRef.current.add(cacheKey);
      setGlossingParagraphIds((prev) => ({ ...prev, [paragraphId]: true }));
      try {
        const glosses = await fetchSmartParagraphGlosses({
          apiKey,
          model: state.settings.geminiChatModel,
          sentences,
        });
        setAiParagraphGlosses((prev) => ({ ...prev, [paragraphId]: glosses }));
        await saveParagraphAiGlosses(story.id, paragraphId, glosses).catch(() => undefined);
      } catch {
        // Fall back silently to offline dictionary glosses
      } finally {
        inFlightGlossRef.current.delete(cacheKey);
        setGlossingParagraphIds((prev) => {
          const next = { ...prev };
          delete next[paragraphId];
          return next;
        });
      }
    },
    [smartGlossEnabled, aiParagraphGlosses, story.id, state.settings.geminiChatModel],
  );

  // Trigger Smart Gloss (AI) on visible paragraphs when Interlinear or Tap/Hover is active
  useEffect(() => {
    if (!smartGlossEnabled || wordGlossMode === 'off') return;
    if (!loadGeminiApiKey()) return;

    const firstP = story.paragraphs[0];
    if (firstP && firstP.sentences.length > 0 && !aiParagraphGlosses[firstP.id]) {
      void ensureParagraphSmartGloss(firstP.id, firstP.sentences);
    }

    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const pId = entry.target.getAttribute('data-paragraph-id');
          if (!pId) continue;
          const found = story.paragraphs.find((p) => p.id === pId);
          if (found && found.sentences.length > 0) {
            void ensureParagraphSmartGloss(found.id, found.sentences);
          }
        }
      },
      { rootMargin: '120px 0px' },
    );

    for (const p of story.paragraphs) {
      const node = paragraphNodesRef.current[p.id];
      if (node) observer.observe(node);
    }

    return () => observer.disconnect();
  }, [smartGlossEnabled, wordGlossMode, story.paragraphs, aiParagraphGlosses, ensureParagraphSmartGloss]);

  const handleTranslateParagraph = useCallback(
    async (pIdx: number) => {
      const targetP = story.paragraphs[pIdx];
      if (!targetP || !targetP.en || targetP.sentences.length > 0) return;

      const cacheKey = `${story.id}::${targetP.id}`;
      if (inFlightTranslateRef.current.has(cacheKey)) return;

      const apiKey = loadGeminiApiKey();
      if (!apiKey) {
        setTranslationError(
          'Add your Gemini API key in Settings to translate English books into German.',
        );
        return;
      }

      inFlightTranslateRef.current.add(cacheKey);
      setTranslationError(null);
      setTranslatingParagraphIds((prev) => ({ ...prev, [targetP.id]: true }));
      try {
        const res = await translateEnglishParagraphToGerman({
          apiKey,
          model: state.settings.geminiChatModel,
          englishParagraph: targetP.en,
          cefr: story.cefr,
        });

        const updatedParagraphs = story.paragraphs.map((p, idx) =>
          idx === pIdx
            ? {
                ...p,
                sentences: res.sentences,
                wordGlosses: { ...(p.wordGlosses ?? {}), ...res.wordGlosses },
                translatedDe: true,
              }
            : p,
        );
        const updatedStory: StoryDetail = {
          ...story,
          paragraphs: updatedParagraphs,
        };
        await saveLocalStory(updatedStory).catch(() => undefined);
        onStoryUpdated?.(updatedStory);
      } catch (err) {
        setTranslationError(
          err instanceof Error ? err.message : 'Unable to translate paragraph to German.',
        );
      } finally {
        inFlightTranslateRef.current.delete(cacheKey);
        setTranslatingParagraphIds((prev) => {
          const next = { ...prev };
          delete next[targetP.id];
          return next;
        });
      }
    },
    [story, state.settings.geminiChatModel, onStoryUpdated],
  );

  // Auto-translate the first untranslated paragraph when opening an English-imported book
  useEffect(() => {
    if (story.sourceLanguage !== 'en') return;
    if (!loadGeminiApiKey()) return;
    const firstPendingIdx = story.paragraphs.findIndex(
      (p) => p.translatedDe === false && p.sentences.length === 0 && Boolean(p.en),
    );
    if (firstPendingIdx === 0) {
      void handleTranslateParagraph(0);
    }
  }, [story.id, story.sourceLanguage, story.paragraphs, handleTranslateParagraph]);

  const stopStoryPlayback = useCallback(() => {
    playbackSessionRef.current += 1;
    stopSpeaking();
    setActiveSentence(null);
    setIsPlayingAudio(false);
  }, []);

  const speakAtCoordinates = useCallback(
    (pIdx: number, sIdx: number, sessionToken: number) => {
      if (sessionToken !== playbackSessionRef.current) return;
      const paragraph = story.paragraphs[pIdx];
      const sentence = paragraph?.sentences[sIdx];
      if (!sentence) {
        setActiveSentence(null);
        setIsPlayingAudio(false);
        return;
      }

      setActiveSentence({ pIdx, sIdx });
      setIsPlayingAudio(true);

      speakGerman(
        sentence,
        {
          ...state.settings,
          ttsRate: storySpeed,
        },
        {
          onEnd: () => {
            if (sessionToken !== playbackSessionRef.current) return;
            if (!autoAdvanceRef.current) {
              setActiveSentence(null);
              setIsPlayingAudio(false);
              return;
            }
            const nextS = sIdx + 1;
            if (nextS < paragraph.sentences.length) {
              speakAtCoordinates(pIdx, nextS, sessionToken);
            } else if (pIdx + 1 < story.paragraphs.length) {
              speakAtCoordinates(pIdx + 1, 0, sessionToken);
            } else {
              setActiveSentence(null);
              setIsPlayingAudio(false);
            }
          },
          onError: () => {
            if (sessionToken !== playbackSessionRef.current) return;
            setActiveSentence(null);
            setIsPlayingAudio(false);
          },
        },
      );
    },
    [story.paragraphs, state.settings, storySpeed],
  );

  const handlePlaySentence = (pIdx: number, sIdx: number) => {
    const nextToken = playbackSessionRef.current + 1;
    playbackSessionRef.current = nextToken;
    speakAtCoordinates(pIdx, sIdx, nextToken);
  };

  const handlePlayNext = () => {
    const nextToken = playbackSessionRef.current + 1;
    playbackSessionRef.current = nextToken;
    if (!activeSentence) {
      speakAtCoordinates(0, 0, nextToken);
      return;
    }
    const curP = story.paragraphs[activeSentence.pIdx];
    if (curP && activeSentence.sIdx + 1 < curP.sentences.length) {
      speakAtCoordinates(activeSentence.pIdx, activeSentence.sIdx + 1, nextToken);
    } else if (activeSentence.pIdx + 1 < story.paragraphs.length) {
      speakAtCoordinates(activeSentence.pIdx + 1, 0, nextToken);
    } else {
      stopStoryPlayback();
    }
  };

  const handlePlayParagraph = (pIdx: number) => {
    const paragraph = story.paragraphs[pIdx];
    if (!paragraph || paragraph.sentences.length === 0) return;
    const nextToken = playbackSessionRef.current + 1;
    playbackSessionRef.current = nextToken;
    setActiveSentence({ pIdx, sIdx: -1 });
    setIsPlayingAudio(true);

    speakGerman(
      paragraph.sentences.join(' '),
      {
        ...state.settings,
        ttsRate: storySpeed,
      },
      {
        onEnd: () => {
          if (nextToken !== playbackSessionRef.current) return;
          setActiveSentence(null);
          setIsPlayingAudio(false);
        },
        onError: () => {
          if (nextToken !== playbackSessionRef.current) return;
          setActiveSentence(null);
          setIsPlayingAudio(false);
        },
      },
    );
  };

  const getMergedGlossesForParagraph = useCallback(
    (paragraphId: string, paragraphGlosses?: Record<string, string>) => {
      const smartMap = smartGlossEnabled ? aiParagraphGlosses[paragraphId] : undefined;
      return {
        ...(story.wordGlosses ?? {}),
        ...(paragraphGlosses ?? {}),
        ...(smartMap ?? {}),
      };
    },
    [story.wordGlosses, smartGlossEnabled, aiParagraphGlosses],
  );

  const inspectWord = useCallback(
    (rawWord: string, paragraphId: string, paragraphGlosses?: Record<string, string>) => {
      const clean = cleanWordToken(rawWord);
      if (!clean) return;
      const mergedGlosses = getMergedGlossesForParagraph(paragraphId, paragraphGlosses);
      const resolved = resolveWordGloss(clean, mergedGlosses, vocabIndex);
      setSelectedWord({ word: clean, resolved });
      setSavedNotice(null);
    },
    [getMergedGlossesForParagraph, vocabIndex],
  );

  const handleTextSelectionCapture = () => {
    const sel = window.getSelection?.()?.toString().replace(/\s+/g, ' ').trim() ?? '';
    if (sel.length >= 2 && sel.length <= 240) {
      setSelectionText(sel);
    } else {
      setSelectionText('');
    }
  };

  const handleReadSelection = () => {
    if (!selectionText) return;
    speakGerman(selectionText, { ...state.settings, ttsRate: storySpeed });
  };

  const handleLookupSelection = () => {
    if (!selectionText) return;
    const firstWord = selectionText.split(/\s+/)[0] ?? selectionText;
    const clean = cleanWordToken(selectionText) || cleanWordToken(firstWord);
    const resolved = resolveWordGloss(clean, story.wordGlosses, vocabIndex);
    setSelectedWord({ word: selectionText, resolved });
  };

  const handleSaveSelectedToFlashcards = () => {
    if (!selectedWord) return;
    if (selectedWord.resolved.vocabMatch) {
      const matched = selectedWord.resolved.vocabMatch;
      const already = state.starredVocabIds.includes(matched.id);
      toggleStarVocab(matched.id);
      setSavedNotice(
        already
          ? `Removed "${matched.german}" from Starred Flashcards.`
          : `Saved "${matched.german}" to Starred Flashcards.`,
      );
      return;
    }

    const customId = `story-word-${selectedWord.word.toLowerCase().replace(/[^a-z0-9äöüß]+/gi, '-')}`;
    const customItem: VocabItem = {
      id: customId,
      german: selectedWord.word,
      article: null,
      gender: 'unknown',
      type: selectedWord.word.includes(' ') ? 'phrase' : 'noun',
      cefr: story.cefr,
      english: selectedWord.resolved.gloss || `From story: ${story.title}`,
      exampleDe: selectedWord.word,
      exampleEn: selectedWord.resolved.gloss || '',
      category: 'Story Words',
      tags: ['story', story.genre],
      source: `story:${story.id}`,
    };
    saveCustomFlashcard(customItem);
    setSavedNotice(`Saved "${selectedWord.word}" to Starred Flashcards.`);
  };

  const toggleParagraphCompleted = (pId: string, pIdx: number) => {
    const existing = progress?.completedParagraphIds ?? [];
    const nextIds = existing.includes(pId)
      ? existing.filter((id) => id !== pId)
      : [...existing, pId];
    onUpdateProgress({
      storyId: story.id,
      completedParagraphIds: nextIds,
      lastParagraphIndex: pIdx,
      completed: nextIds.length >= story.paragraphs.length,
      quizScore: progress?.quizScore,
      updatedAtUtc: new Date().toISOString(),
    });
  };

  const toggleStoryCompleted = () => {
    const markComplete = !(progress?.completed ?? false);
    onUpdateProgress({
      storyId: story.id,
      completedParagraphIds: markComplete ? story.paragraphs.map((p) => p.id) : [],
      lastParagraphIndex: markComplete ? story.paragraphs.length - 1 : 0,
      completed: markComplete,
      quizScore: progress?.quizScore,
      updatedAtUtc: new Date().toISOString(),
    });
  };

  const handleSelectQuizAnswer = (qId: string, option: string) => {
    if (quizAnswers[qId]) return;
    const next = { ...quizAnswers, [qId]: option };
    setQuizAnswers(next);

    if (Object.keys(next).length === story.quiz.length) {
      const score = story.quiz.reduce(
        (acc, q) => acc + (next[q.id] === q.answer ? 1 : 0),
        0,
      );
      onUpdateProgress({
        storyId: story.id,
        completedParagraphIds: progress?.completedParagraphIds ?? story.paragraphs.map((p) => p.id),
        lastParagraphIndex: story.paragraphs.length - 1,
        completed: true,
        quizScore: {
          score,
          total: story.quiz.length,
          completedAtUtc: new Date().toISOString(),
        },
        updatedAtUtc: new Date().toISOString(),
      });
    }
  };

  const completedCount = progress?.completedParagraphIds.length ?? 0;
  const quizCorrectCount = useMemo(
    () =>
      story.quiz.reduce((acc, q) => acc + (quizAnswers[q.id] === q.answer ? 1 : 0), 0),
    [story.quiz, quizAnswers],
  );

  return (
    <article className="space-y-5">
      {/* Story Header */}
      <header className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={[
                  'rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                  getCefrBadgeClasses(story.cefr),
                ].join(' ')}
              >
                {story.cefr}
              </span>
              <span className="rounded-full bg-[var(--app-surface-alt)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--app-text-muted)]">
                {story.genre}
              </span>
              {story.sourceLanguage === 'en' && (
                <span className="rounded-full bg-[var(--app-accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--app-accent-text)]">
                  EN → DE Translation
                </span>
              )}
              <span className="text-xs text-[var(--app-text-muted)]">
                {story.wordCount.toLocaleString()} words · {story.readingMinutes} min ·{' '}
                {Math.round(story.dialogueRatio * 100)}% dialogue
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--app-text)] sm:text-2xl">
              {story.title}
            </h2>
            <p className="text-sm text-[var(--app-text-muted)]">{story.summaryEn}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleStoryCompleted}
              aria-pressed={progress?.completed ?? false}
              className={[
                'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                progress?.completed
                  ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]'
                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)] hover:border-[var(--app-accent)]',
              ].join(' ')}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {progress?.completed ? 'Finished' : 'Mark Read'}
            </button>

            {onDeleteLocalStory && (story.source === 'upload' || story.source === 'ai') && (
              <button
                type="button"
                onClick={() => onDeleteLocalStory(story.id)}
                aria-label={`Delete local story ${story.title}`}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--die-text)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </button>
            )}
          </div>
        </div>

        {/* Reader Controls Bar: Word Gloss Mode + Smart Gloss + Audio Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--app-border)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--app-text-muted)]">
              Word Gloss:
            </span>
            <div
              role="group"
              aria-label="Word Gloss mode"
              className="inline-flex rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-0.5"
            >
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'tap', label: 'Tap/Hover' },
                  { id: 'interlinear', label: 'Interlinear' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={wordGlossMode === opt.id}
                  onClick={() => setWordGlossMode(opt.id)}
                  className={[
                    'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                    wordGlossMode === opt.id
                      ? 'bg-[var(--app-accent)] text-white'
                      : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setWordGlossMode((m) => (m === 'interlinear' ? 'off' : 'interlinear'))
              }
              className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
            >
              {wordGlossMode === 'interlinear' ? 'Hide Interlinear' : 'Show Interlinear'}
            </button>

            <label
              title={
                hasApiKey
                  ? 'Uses your BYOK Gemini key to fetch cached contextual glosses for visible paragraphs'
                  : 'Add a Gemini BYOK key in Settings to enable contextual AI glossing'
              }
              className={[
                'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold',
                hasApiKey
                  ? 'cursor-pointer border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]'
                  : 'cursor-not-allowed border-[var(--app-border)] bg-[var(--app-surface-alt)]/50 text-[var(--app-text-muted)] opacity-75',
              ].join(' ')}
            >
              <input
                type="checkbox"
                checked={smartGlossEnabled && hasApiKey}
                disabled={!hasApiKey}
                onChange={(e) => setSmartGlossEnabled(e.target.checked)}
                className="h-3.5 w-3.5 accent-[var(--app-accent)]"
              />
              <Sparkles className="h-3 w-3 text-[var(--app-accent)]" aria-hidden="true" />
              Smart Gloss (AI)
            </label>
          </div>

          {/* Tiered Audio Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Reading speed"
              className="inline-flex rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-0.5"
            >
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  aria-pressed={storySpeed === spd}
                  onClick={() => setStorySpeed(spd)}
                  className={[
                    'rounded-lg px-2 py-1 text-[11px] font-semibold',
                    storySpeed === spd
                      ? 'bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]'
                      : 'text-[var(--app-text-muted)]',
                  ].join(' ')}
                >
                  {spd.toFixed(1)}×
                </button>
              ))}
            </div>

            {isBeginnerAudioTier && (
              <>
                <button
                  type="button"
                  onClick={handlePlayNext}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--app-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Play Next
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1.5 text-xs font-semibold text-[var(--app-text)]">
                  <input
                    type="checkbox"
                    checked={autoAdvance}
                    onChange={(e) => setAutoAdvance(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--app-accent)]"
                  />
                  Auto-Advance
                </label>
              </>
            )}

            {isPlayingAudio && (
              <button
                type="button"
                onClick={stopStoryPlayback}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--die-text)]"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
                Stop
              </button>
            )}
          </div>
        </div>

        {/* Optional Chapter Jump Bar for Imported EPUB / Multi-page PDF */}
        {story.chapters && story.chapters.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--app-border)] pt-3">
            <label htmlFor="story-chapter-jump" className="text-xs font-semibold text-[var(--app-text-muted)]">
              Chapter:
            </label>
            <select
              id="story-chapter-jump"
              onChange={(e) => {
                const idx = Number.parseInt(e.target.value, 10);
                const el = document.getElementById(`story-p-${idx}`);
                el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="max-w-xs rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1 text-xs text-[var(--app-text)]"
            >
              {story.chapters.map((ch) => (
                <option key={ch.id} value={ch.paragraphStartIndex}>
                  {ch.title}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-[var(--app-text-muted)]">
              Progress: {completedCount}/{story.paragraphs.length} paragraphs
            </span>
          </div>
        )}
      </header>

      {translationError && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-4 py-2.5 text-xs text-[var(--die-text)]"
        >
          {translationError}
        </div>
      )}

      {/* B1-C2 Highlight-to-Read Action Pill */}
      {!isBeginnerAudioTier && selectionText && (
        <div
          role="region"
          aria-label="Selection actions"
          className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--app-accent)] bg-[var(--app-surface)] px-4 py-2.5 shadow-md"
        >
          <p className="truncate text-xs text-[var(--app-text)]">
            <span className="font-semibold text-[var(--app-accent-text)]">Selected:</span>{' '}
            „{selectionText}“
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReadSelection}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--app-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Read Selection
            </button>
            <button
              type="button"
              onClick={handleLookupSelection}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
            >
              <Search className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
              Look Up
            </button>
            <button
              type="button"
              onClick={() => setSelectionText('')}
              aria-label="Clear selection bar"
              className="rounded-lg p-1 text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Selected Word Gloss Popover */}
      {selectedWord && (
        <aside
          aria-label="Word lookup popover"
          className="rounded-2xl border border-[var(--app-accent)] bg-[var(--app-surface)] p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {selectedWord.resolved.vocabMatch?.article && (
                  <span
                    className={[
                      'rounded-full border px-2 py-0.5 text-xs font-bold',
                      getArticleBadgeClasses(selectedWord.resolved.vocabMatch.article),
                    ].join(' ')}
                  >
                    {selectedWord.resolved.vocabMatch.article}
                  </span>
                )}
                <h3 className="text-base font-bold text-[var(--app-text)]">
                  {selectedWord.resolved.vocabMatch?.german ?? selectedWord.word}
                </h3>
                {selectedWord.resolved.vocabMatch?.cefr && (
                  <span
                    className={[
                      'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                      getCefrBadgeClasses(selectedWord.resolved.vocabMatch.cefr),
                    ].join(' ')}
                  >
                    {selectedWord.resolved.vocabMatch.cefr}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-[var(--app-text-muted)]">
                {selectedWord.resolved.gloss ??
                  selectedWord.resolved.vocabMatch?.english ??
                  'No offline gloss found — use external Dictionary lookup below.'}
              </p>
              {selectedWord.resolved.vocabMatch?.exampleDe && (
                <p className="text-xs italic text-[var(--app-text-muted)]">
                  „{selectedWord.resolved.vocabMatch.exampleDe}“
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => speakGerman(selectedWord.word, state.settings)}
                aria-label={`Pronounce ${selectedWord.word}`}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
              >
                <Volume2 className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
                Speak
              </button>
              <button
                type="button"
                onClick={handleSaveSelectedToFlashcards}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--app-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Save to Flashcards
              </button>
              <Link
                to={`/dictionary?q=${encodeURIComponent(selectedWord.word)}`}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--app-border)] px-2.5 py-1.5 text-xs font-semibold text-[var(--app-accent-text)]"
              >
                Dictionary
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setSelectedWord(null)}
                aria-label="Close word popover"
                className="rounded-lg p-1.5 text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          {savedNotice && (
            <p className="mt-2 text-xs font-semibold text-[var(--app-accent-text)]">
              {savedNotice}
            </p>
          )}
        </aside>
      )}

      {/* Story Body Paragraphs */}
      <div
        onMouseUp={handleTextSelectionCapture}
        onTouchEnd={handleTextSelectionCapture}
        className="space-y-4"
      >
        {story.paragraphs.map((paragraph, pIdx) => {
          const isEnOpen = Boolean(revealedParagraphEn[paragraph.id]);
          const isParagraphRead = progress?.completedParagraphIds.includes(paragraph.id) ?? false;
          const isWholeParagraphPlaying =
            activeSentence?.pIdx === pIdx && activeSentence.sIdx === -1;
          const needsGermanTranslation =
            story.sourceLanguage === 'en' && paragraph.sentences.length === 0 && Boolean(paragraph.en);
          const isTranslating = Boolean(translatingParagraphIds[paragraph.id]);
          const isSmartGlossing = Boolean(glossingParagraphIds[paragraph.id]);
          const mergedGlosses = getMergedGlossesForParagraph(paragraph.id, paragraph.wordGlosses);

          return (
            <section
              key={paragraph.id}
              id={`story-p-${pIdx}`}
              data-paragraph-id={paragraph.id}
              ref={(el) => {
                paragraphNodesRef.current[paragraph.id] = el;
              }}
              className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs"
            >
              {/* Paragraph Header */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--app-border)]/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--app-text-muted)]">
                    Paragraph {pIdx + 1}
                  </span>
                  {isSmartGlossing && (
                    <span className="text-[11px] font-medium text-[var(--app-accent-text)]">
                      · Smart Glossing...
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!isBeginnerAudioTier && !needsGermanTranslation && (
                    <button
                      type="button"
                      onClick={() => handlePlayParagraph(pIdx)}
                      aria-pressed={isWholeParagraphPlaying}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
                    >
                      <Play className="h-3 w-3 text-[var(--app-accent)]" aria-hidden="true" />
                      Play Paragraph
                    </button>
                  )}

                  {paragraph.en && !needsGermanTranslation && (
                    <button
                      type="button"
                      aria-expanded={isEnOpen}
                      onClick={() =>
                        setRevealedParagraphEn((prev) => ({
                          ...prev,
                          [paragraph.id]: !prev[paragraph.id],
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--app-text-muted)] hover:text-[var(--app-text)]"
                    >
                      <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                      {isEnOpen ? 'Hide Paragraph EN' : 'Show Paragraph EN'}
                    </button>
                  )}

                  <button
                    type="button"
                    aria-pressed={isParagraphRead}
                    onClick={() => toggleParagraphCompleted(paragraph.id, pIdx)}
                    aria-label={`Mark paragraph ${pIdx + 1} read`}
                    className={[
                      'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold',
                      isParagraphRead
                        ? 'bg-[var(--das-bg)] text-[var(--das-text)]'
                        : 'text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)]',
                    ].join(' ')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {needsGermanTranslation ? (
                <div className="space-y-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-4">
                  <p className="text-sm leading-relaxed text-[var(--app-text)]">{paragraph.en}</p>
                  <button
                    type="button"
                    disabled={isTranslating}
                    onClick={() => void handleTranslateParagraph(pIdx)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)] disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {isTranslating
                      ? `Translating to ${story.cefr} German...`
                      : `Translate Paragraph to ${story.cefr} German`}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {paragraph.sentences.map((sentence, sIdx) => {
                    const isActive =
                      activeSentence?.pIdx === pIdx && activeSentence.sIdx === sIdx;
                    const tokens = tokenizeSentenceForInterlinear(sentence);

                    return (
                      <div
                        key={`${paragraph.id}-s-${sIdx}`}
                        className={[
                          'rounded-xl px-2.5 py-1.5 transition-colors',
                          isActive
                            ? 'bg-[var(--app-accent-soft)]/70 ring-1 ring-[var(--app-accent)]'
                            : '',
                        ].join(' ')}
                      >
                        <div className="flex items-start gap-2">
                          {isBeginnerAudioTier && (
                            <button
                              type="button"
                              onClick={() => handlePlaySentence(pIdx, sIdx)}
                              aria-label={`Play sentence ${sIdx + 1} of paragraph ${pIdx + 1}`}
                              className="mt-1 shrink-0 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-1 text-[var(--app-accent)] hover:border-[var(--app-accent)]"
                            >
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}

                          {wordGlossMode === 'interlinear' ? (
                            <div
                              className="flex flex-wrap items-start"
                              style={{ columnGap: '0.45rem', rowGap: '0.9rem' }}
                            >
                              {tokens.map((tok) => {
                                const resolved = tok.hasLetters
                                  ? resolveWordGloss(tok.cleanWord, mergedGlosses, vocabIndex)
                                  : { gloss: null, inlineGloss: null, vocabMatch: null };

                                return (
                                  <button
                                    key={tok.id}
                                    type="button"
                                    onClick={() =>
                                      tok.hasLetters &&
                                      inspectWord(tok.cleanWord, paragraph.id, paragraph.wordGlosses)
                                    }
                                    className="inline-flex flex-col items-center rounded px-0.5 text-center transition-colors hover:bg-[var(--app-surface-alt)]"
                                  >
                                    <span className="text-[1rem] leading-snug text-[var(--text-primary)]">
                                      {tok.displayText}
                                    </span>
                                    <span className="max-w-[9ch] truncate text-center text-[0.68rem] leading-[1.1] text-[var(--text-secondary)]">
                                      {resolved.inlineGloss ?? '\u00A0'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : wordGlossMode === 'tap' ? (
                            <p className="flex flex-wrap gap-x-1.5 gap-y-1 text-[1.02rem] leading-relaxed text-[var(--text-primary)]">
                              {tokens.map((tok) =>
                                tok.hasLetters ? (
                                  <button
                                    key={tok.id}
                                    type="button"
                                    onClick={() =>
                                      inspectWord(tok.cleanWord, paragraph.id, paragraph.wordGlosses)
                                    }
                                    title={
                                      resolveWordGloss(tok.cleanWord, mergedGlosses, vocabIndex)
                                        .gloss ?? undefined
                                    }
                                    className="rounded px-0.5 text-left transition-colors hover:bg-[var(--app-accent-soft)] hover:text-[var(--app-accent-text)]"
                                  >
                                    {tok.displayText}
                                  </button>
                                ) : (
                                  <span key={tok.id}>{tok.displayText}</span>
                                ),
                              )}
                            </p>
                          ) : (
                            <p className="text-[1.02rem] leading-relaxed text-[var(--text-primary)]">
                              {sentence}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Hidden-by-Default English Translation */}
              {paragraph.en && !needsGermanTranslation && isEnOpen && (
                <p className="mt-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--app-text-muted)]">
                  {paragraph.en}
                </p>
              )}
            </section>
          );
        })}
      </div>

      {/* Key Vocab & Idioms Accordion */}
      {(story.keyVocab.length > 0 || story.idioms.length > 0) && (
        <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-xs">
          <button
            type="button"
            aria-expanded={showKeyVocab}
            onClick={() => setShowKeyVocab((o) => !o)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-bold text-[var(--app-text)]"
          >
            <span className="inline-flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
              Key Vocabulary &amp; Idioms ({story.keyVocab.length + story.idioms.length})
            </span>
            {showKeyVocab ? (
              <ChevronDown className="h-4 w-4 text-[var(--app-text-muted)]" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--app-text-muted)]" aria-hidden="true" />
            )}
          </button>

          {showKeyVocab && (
            <div className="space-y-4 border-t border-[var(--app-border)] px-5 py-4">
              {story.keyVocab.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {story.keyVocab.map((kv) => (
                    <div
                      key={`${kv.german}-${kv.english}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        {kv.article && (
                          <span
                            className={[
                              'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                              getArticleBadgeClasses(kv.article),
                            ].join(' ')}
                          >
                            {kv.article}
                          </span>
                        )}
                        <span className="font-bold text-[var(--app-text)]">{kv.german}</span>
                        <span className="text-[var(--app-text-muted)]">— {kv.english}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          speakGerman(
                            kv.article ? `${kv.article} ${kv.german}` : kv.german,
                            state.settings,
                          )
                        }
                        aria-label={`Speak ${kv.german}`}
                        className="rounded-lg p-1 text-[var(--app-accent)] hover:bg-[var(--app-surface)]"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {story.idioms.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-muted)]">
                    Natural Idioms &amp; Expressions
                  </h4>
                  {story.idioms.map((id) => (
                    <div
                      key={id.phraseDe}
                      className="rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)]/50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[var(--app-text)]">{id.phraseDe}</span>
                        <button
                          type="button"
                          onClick={() => speakGerman(id.phraseDe, state.settings)}
                          aria-label={`Speak idiom ${id.phraseDe}`}
                          className="rounded-lg p-1 text-[var(--app-accent)]"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[var(--app-text)]">{id.meaningEn}</p>
                      {id.note && (
                        <p className="mt-0.5 text-[11px] text-[var(--app-text-muted)]">{id.note}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Comprehension Quiz Accordion */}
      {story.quiz.length > 0 && (
        <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-xs">
          <button
            type="button"
            aria-expanded={showQuiz}
            onClick={() => setShowQuiz((o) => !o)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-bold text-[var(--app-text)]"
          >
            <span className="inline-flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
              Comprehension Quiz ({story.quiz.length} questions)
              {progress?.quizScore && (
                <span className="rounded-full bg-[var(--das-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--das-text)]">
                  Best: {progress.quizScore.score}/{progress.quizScore.total}
                </span>
              )}
            </span>
            {showQuiz ? (
              <ChevronDown className="h-4 w-4 text-[var(--app-text-muted)]" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--app-text-muted)]" aria-hidden="true" />
            )}
          </button>

          {showQuiz && (
            <div className="space-y-4 border-t border-[var(--app-border)] px-5 py-4">
              {story.quiz.map((q, qIdx) => {
                const chosen = quizAnswers[q.id];
                const isCorrect = chosen === q.answer;
                return (
                  <div
                    key={q.id}
                    className="space-y-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-4"
                  >
                    <p className="text-sm font-semibold text-[var(--app-text)]">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const selected = chosen === opt;
                        const rightOpt = chosen && opt === q.answer;
                        const wrongOpt = selected && !isCorrect;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={Boolean(chosen)}
                            onClick={() => handleSelectQuizAnswer(q.id, opt)}
                            className={[
                              'w-full rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors',
                              rightOpt
                                ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)] font-semibold'
                                : wrongOpt
                                  ? 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]'
                                  : 'border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] hover:border-[var(--app-accent)]',
                            ].join(' ')}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {chosen && (
                      <p className="text-xs text-[var(--app-text-muted)]">
                        {isCorrect ? 'Correct! ' : `Answer: ${q.answer}. `}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              {Object.keys(quizAnswers).length === story.quiz.length && (
                <p className="rounded-xl bg-[var(--app-accent-soft)] px-4 py-2.5 text-xs font-bold text-[var(--app-accent-text)]">
                  Quiz completed: {quizCorrectCount} / {story.quiz.length} correct!
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </article>
  );
}
