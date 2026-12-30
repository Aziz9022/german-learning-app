import {
  BookOpenText,
  CheckCircle2,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { loadStoriesByLevel, loadStoryIndex } from '../../lib/storyData';
import {
  deleteLocalStory,
  getAllLocalStories,
  getAllStoryProgress,
  saveLocalStory,
  saveStoryProgress,
} from '../../lib/storyDb';
import { buildVocabGlossIndex } from '../../lib/storyGloss';
import { parseImportedStoryFile } from '../../lib/storyImporter';
import { getActiveVoiceLabel } from '../../lib/tts';
import { loadVocab } from '../../lib/vocabData';
import type { CefrLevel, VocabItem } from '../../types/content';
import {
  STORY_GENRES,
  type StoryDetail,
  type StoryGenre,
  type StoryReadingProgress,
  type StorySource,
  type StorySummary,
} from '../../types/stories';
import { CustomStoryModal } from './CustomStoryModal';
import { StoryReader } from './StoryReader';

type GenreFilter = 'all' | StoryGenre;

export function StoriesPage() {
  const { state } = useAppState();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [builtinIndex, setBuiltinIndex] = useState<StorySummary[]>([]);
  const [localStories, setLocalStories] = useState<StoryDetail[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, StoryReadingProgress>>({});
  const [baseVocab, setBaseVocab] = useState<VocabItem[]>([]);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Compact dropdown filters
  const [levelFilter, setLevelFilter] = useState<CefrFilter>('all');
  const [genreFilter, setGenreFilter] = useState<GenreFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<StorySource>('builtin');
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [showLibrary, setShowLibrary] = useState(true);

  const [selectedId, setSelectedId] = useState<string>('');
  const [activeStory, setActiveStory] = useState<StoryDetail | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);

  const vocabIndex = useMemo(() => {
    const merged = [...(state.customVocab ?? []), ...baseVocab];
    return buildVocabGlossIndex(merged);
  }, [baseVocab, state.customVocab]);

  const loadInitialData = useCallback(async () => {
    setStatus('loading');
    setErrorMsg(null);
    try {
      const [indexList, savedLocal, savedProg, vocabData] = await Promise.all([
        loadStoryIndex(),
        getAllLocalStories().catch(() => [] as StoryDetail[]),
        getAllStoryProgress().catch(() => ({}) as Record<string, StoryReadingProgress>),
        loadVocab().catch(() => [] as VocabItem[]),
      ]);
      setBuiltinIndex(indexList);
      setLocalStories(savedLocal);
      setProgressMap(savedProg);
      setBaseVocab(vocabData);
      if (indexList[0]) {
        setSelectedId(indexList[0].id);
      }
      setStatus('ready');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load German stories library.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  // Close + Add Story dropdown on Escape
  useEffect(() => {
    if (!addMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAddMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addMenuOpen]);

  const uploadStories = useMemo(
    () => localStories.filter((s) => s.source === 'upload'),
    [localStories],
  );
  const aiStories = useMemo(
    () => localStories.filter((s) => s.source === 'ai'),
    [localStories],
  );

  const filteredSummaries = useMemo<StorySummary[]>(() => {
    const sourcePool: StorySummary[] =
      sourceFilter === 'builtin'
        ? builtinIndex
        : sourceFilter === 'upload'
          ? uploadStories
          : aiStories;

    return sourcePool.filter((item) => {
      if (levelFilter !== 'all' && item.cefr !== levelFilter) return false;
      if (genreFilter !== 'all' && item.genre !== genreFilter) return false;
      return true;
    });
  }, [sourceFilter, builtinIndex, uploadStories, aiStories, levelFilter, genreFilter]);

  // Keep selected story aligned with filtered list
  useEffect(() => {
    if (filteredSummaries.length === 0) {
      setActiveStory(null);
      return;
    }
    const stillVisible = filteredSummaries.some((s) => s.id === selectedId);
    if (!stillVisible) {
      setSelectedId(filteredSummaries[0].id);
    }
  }, [filteredSummaries, selectedId]);

  // Lazily fetch the selected CEFR shard when a built-in story is picked
  useEffect(() => {
    if (!selectedId) {
      setActiveStory(null);
      return;
    }

    const localMatch = localStories.find((s) => s.id === selectedId);
    if (localMatch) {
      setActiveStory(localMatch);
      return;
    }

    const summary = builtinIndex.find((s) => s.id === selectedId);
    if (!summary) return;

    let cancelled = false;
    setLoadingStory(true);
    loadStoriesByLevel(summary.cefr)
      .then((stories) => {
        if (cancelled) return;
        const found = stories.find((s) => s.id === summary.id) ?? null;
        setActiveStory(found);
      })
      .catch(() => {
        if (!cancelled) setActiveStory(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingStory(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId, builtinIndex, localStories]);

  const handleUpdateProgress = useCallback(async (next: StoryReadingProgress) => {
    setProgressMap((prev) => ({ ...prev, [next.storyId]: next }));
    try {
      await saveStoryProgress(next);
    } catch {
      // Keep UI responsive even if storage write fails
    }
  }, []);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    setImportBusy(true);
    try {
      const imported = await parseImportedStoryFile(file);
      await saveLocalStory(imported);
      setLocalStories((prev) => [imported, ...prev]);
      setSourceFilter('upload');
      setLevelFilter('all');
      setGenreFilter('all');
      setSelectedId(imported.id);
      setActiveStory(imported);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Unable to import the selected file.');
    } finally {
      setImportBusy(false);
    }
  };

  const handleCustomStoryCreated = (story: StoryDetail) => {
    setLocalStories((prev) => [story, ...prev]);
    setSourceFilter('ai');
    setLevelFilter('all');
    setGenreFilter('all');
    setSelectedId(story.id);
    setActiveStory(story);
  };

  const handleDeleteLocal = async (storyId: string) => {
    await deleteLocalStory(storyId);
    setLocalStories((prev) => prev.filter((s) => s.id !== storyId));
    if (selectedId === storyId) {
      setSelectedId('');
      setActiveStory(null);
    }
  };

  const activeVoiceLabel = useMemo(() => getActiveVoiceLabel(state.settings), [state.settings]);
  const defaultModalCefr: CefrLevel = levelFilter === 'all' ? 'A2' : levelFilter;
  const defaultModalGenre: StoryGenre =
    genreFilter === 'all' ? 'Everyday & Slice of Life' : genreFilter;

  if (status === 'loading') {
    return (
      <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]">
        Loading German Stories library...
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="space-y-3 rounded-2xl border border-[var(--die-border)] bg-[var(--die-bg)] p-6 text-sm text-[var(--die-text)]">
        <p className="font-semibold">{errorMsg}</p>
        <button
          type="button"
          onClick={() => void loadInitialData()}
          className="rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header + Active Voice Badge + Hide Library toggle */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
            German Stories Reader
          </h1>
          <p className="mt-0.5 text-sm text-[var(--app-text-muted)]">
            Graded A1–C2 reading with interlinear glossing, tiered audio, and local EPUB/PDF/TXT import.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
          >
            <BookOpenText className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
            <span>{activeVoiceLabel}</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowLibrary((v) => !v)}
            aria-expanded={showLibrary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
          >
            {showLibrary ? (
              <PanelLeftClose className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
            )}
            {showLibrary ? 'Hide Library' : 'Show Library'}
          </button>
        </div>
      </header>

      {/* Compact Dropdown Toolbar (No Clutter) */}
      <section
        aria-label="Story library controls"
        className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3 shadow-xs"
      >
        <div className="flex items-center gap-1.5">
          <label htmlFor="story-level-select" className="text-xs font-semibold text-[var(--app-text-muted)]">
            Level
          </label>
          <select
            id="story-level-select"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as CefrFilter)}
            className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1.5 text-xs font-semibold text-[var(--app-text)]"
          >
            <option value="all">All</option>
            {CEFR_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="story-genre-select" className="text-xs font-semibold text-[var(--app-text-muted)]">
            Genre
          </label>
          <select
            id="story-genre-select"
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value as GenreFilter)}
            className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1.5 text-xs font-semibold text-[var(--app-text)]"
          >
            <option value="all">All Genres</option>
            {STORY_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="story-source-select" className="text-xs font-semibold text-[var(--app-text-muted)]">
            Source
          </label>
          <select
            id="story-source-select"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as StorySource)}
            className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-1.5 text-xs font-semibold text-[var(--app-text)]"
          >
            <option value="builtin">Built-in Library ({builtinIndex.length})</option>
            <option value="upload">My Uploads (Local) ({uploadStories.length})</option>
            <option value="ai">AI Generated (BYOK) ({aiStories.length})</option>
          </select>
        </div>

        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setAddMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={addMenuOpen}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            + Add Story
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {addMenuOpen && (
            <div
              role="menu"
              aria-label="Add story options"
              className="absolute right-0 top-full z-30 mt-1.5 w-60 space-y-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-1.5 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAddMenuOpen(false);
                  setCustomModalOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
                Generate Custom Story (BYOK)
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAddMenuOpen(false);
                  fileInputRef.current?.click();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
                Upload EPUB / PDF / TXT
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".epub,.pdf,.txt"
            aria-label="Upload EPUB, PDF, or TXT file"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
        </div>
      </section>

      {importBusy && (
        <p role="status" className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--app-text)]">
          Decoding book locally in your browser...
        </p>
      )}

      {importError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-4 py-2.5 text-xs font-medium text-[var(--die-text)]"
        >
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split: Collapsible Library Sidebar + Focused Reader */}
      <div className={showLibrary ? 'grid grid-cols-1 gap-5 lg:grid-cols-12' : 'space-y-5'}>
        {showLibrary && (
          <aside aria-label="Story library list" className="space-y-2.5 lg:col-span-4">
            {filteredSummaries.length === 0 ? (
              <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 text-xs text-[var(--app-text-muted)]">
                <p className="font-semibold text-[var(--app-text)]">No stories match this filter.</p>
                <p className="mt-1">
                  {sourceFilter === 'upload'
                    ? 'Use "+ Add Story" -> Upload EPUB / PDF / TXT to read any German book offline in your browser.'
                    : sourceFilter === 'ai'
                      ? 'Use "+ Add Story" -> Generate Custom Story (BYOK) to craft a custom story.'
                      : 'Try resetting Level or Genre filters.'}
                </p>
              </div>
            ) : (
              filteredSummaries.map((item) => {
                const isSelected = item.id === selectedId;
                const prog = progressMap[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={[
                      'w-full rounded-2xl border p-4 text-left transition-colors',
                      isSelected
                        ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)]/50'
                        : 'border-[var(--app-border)] bg-[var(--app-surface)] hover:bg-[var(--app-surface-alt)]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={[
                          'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                          getCefrBadgeClasses(item.cefr),
                        ].join(' ')}
                      >
                        {item.cefr}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--app-text-muted)]">
                        {prog?.completed && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--das-text)]" aria-hidden="true" />
                        )}
                        {item.readingMinutes} min · {item.wordCount.toLocaleString()}w
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[var(--app-text)]">{item.title}</h3>
                    <p className="mt-0.5 text-[11px] font-medium text-[var(--app-accent-text)]">
                      {item.genre}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--app-text-muted)]">
                      {item.summaryEn}
                    </p>
                  </button>
                );
              })
            )}
          </aside>
        )}

        <div className={showLibrary ? 'lg:col-span-8' : ''}>
          {loadingStory ? (
            <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]">
              Loading story chapter...
            </div>
          ) : activeStory ? (
            <StoryReader
              story={activeStory}
              vocabIndex={vocabIndex}
              progress={progressMap[activeStory.id]}
              onUpdateProgress={(p) => void handleUpdateProgress(p)}
              onDeleteLocalStory={(id) => void handleDeleteLocal(id)}
            />
          ) : (
            <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-8 text-center text-sm text-[var(--app-text-muted)]">
              Select a story from the library or add your own via &ldquo;+ Add Story&rdquo;.
            </div>
          )}
        </div>
      </div>

      <CustomStoryModal
        open={customModalOpen}
        defaultCefr={defaultModalCefr}
        defaultGenre={defaultModalGenre}
        onClose={() => setCustomModalOpen(false)}
        onCreated={handleCustomStoryCreated}
      />
    </div>
  );
}
