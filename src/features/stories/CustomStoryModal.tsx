import { KeyRound, Sparkles, X } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { CEFR_LEVELS } from '../../lib/cefrStyle';
import { loadGeminiApiKey } from '../../lib/storage';
import { generateCustomStoryByok } from '../../lib/storyData';
import type { CefrLevel } from '../../types/content';
import { STORY_GENRES, type StoryDetail, type StoryGenre } from '../../types/stories';

interface CustomStoryModalProps {
  open: boolean;
  defaultCefr: CefrLevel;
  defaultGenre: StoryGenre;
  onClose: () => void;
  onCreated: (story: StoryDetail) => void;
}

export function CustomStoryModal({
  open,
  defaultCefr,
  defaultGenre,
  onClose,
  onCreated,
}: CustomStoryModalProps) {
  const { state } = useAppState();
  const headingId = useId();
  const apiKey = loadGeminiApiKey();

  const [cefr, setCefr] = useState<CefrLevel>(defaultCefr);
  const [genre, setGenre] = useState<StoryGenre>(defaultGenre);
  const [dialogueHeavy, setDialogueHeavy] = useState(true);
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const created = await generateCustomStoryByok({
        apiKey,
        model: state.settings.geminiChatModel,
        cefr,
        genre,
        dialogueHeavy,
        topic: topic.trim() || `${genre} in Berlin`,
      });
      onCreated(created);
      setTopic('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate custom story.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 text-[var(--app-text)] shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--app-border)] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
            <h2 id={headingId} className="text-base font-bold">
              Generate Custom Story (BYOK)
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!apiKey ? (
          <div className="mt-4 space-y-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-4">
            <div className="flex items-start gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[var(--app-warm)]" aria-hidden="true" />
              <div className="text-xs leading-relaxed text-[var(--app-text-muted)]">
                <p className="font-semibold text-[var(--app-text)]">Gemini BYOK API key required</p>
                <p className="mt-1">
                  Your API key stays strictly in your browser&apos;s local storage and is never stored on any server.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/settings"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
              >
                Add Gemini Key in Settings
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--app-text)]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="custom-story-cefr" className="block text-xs font-semibold text-[var(--app-text-muted)]">
                  CEFR Level
                </label>
                <select
                  id="custom-story-cefr"
                  value={cefr}
                  onChange={(e) => setCefr(e.target.value as CefrLevel)}
                  className="mt-1 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-sm text-[var(--app-text)]"
                >
                  {CEFR_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="custom-story-genre" className="block text-xs font-semibold text-[var(--app-text-muted)]">
                  Genre
                </label>
                <select
                  id="custom-story-genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value as StoryGenre)}
                  className="mt-1 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-sm text-[var(--app-text)]"
                >
                  {STORY_GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="custom-story-topic" className="block text-xs font-semibold text-[var(--app-text-muted)]">
                Topic or Plot Idea
              </label>
              <input
                id="custom-story-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Missing briefcase on the Munich U-Bahn, Tech standup in Hamburg..."
                className="mt-1 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2.5 text-xs font-medium text-[var(--app-text)]">
              <input
                type="checkbox"
                checked={dialogueHeavy}
                onChange={(e) => setDialogueHeavy(e.target.checked)}
                className="h-4 w-4 accent-[var(--app-accent)]"
              />
              <span>Dialogue-heavy storytelling (natural spoken lines &amp; idioms)</span>
            </label>

            {errorMsg && (
              <p role="alert" className="rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-3 py-2 text-xs text-[var(--die-text)]">
                {errorMsg}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-2 text-xs font-semibold text-[var(--app-text)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {submitting ? 'Generating story...' : 'Generate & Save Locally'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
