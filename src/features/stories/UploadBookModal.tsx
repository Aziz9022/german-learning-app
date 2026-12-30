import { KeyRound, Languages, Upload, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { CEFR_LEVELS } from '../../lib/cefrStyle';
import { loadGeminiApiKey } from '../../lib/storage';
import { parseImportedStoryFile } from '../../lib/storyImporter';
import type { CefrLevel } from '../../types/content';
import type { StoryDetail } from '../../types/stories';

interface UploadBookModalProps {
  open: boolean;
  defaultCefr: CefrLevel;
  onClose: () => void;
  onImported: (story: StoryDetail) => void;
}

export function UploadBookModal({
  open,
  defaultCefr,
  onClose,
  onImported,
}: UploadBookModalProps) {
  const headingId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasApiKey = Boolean(loadGeminiApiKey());

  const [sourceLanguage, setSourceLanguage] = useState<'de' | 'en'>('de');
  const [cefr, setCefr] = useState<CefrLevel>(defaultCefr);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setBusy(true);
    try {
      const imported = await parseImportedStoryFile(file, {
        sourceLanguage,
        cefr,
      });
      onImported(imported);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to decode the selected file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={() => {
        if (!busy) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 text-[var(--app-text)] shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--app-border)] pb-3">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
            <h2 id={headingId} className="text-base font-bold">
              Upload Book Locally (IndexedDB)
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close upload modal"
            className="rounded-lg p-1 text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <p className="text-xs leading-relaxed text-[var(--app-text-muted)]">
            Files (<strong>.epub</strong>, text-based <strong>.pdf</strong>, or <strong>.txt</strong>) are parsed strictly inside your browser and stored in local IndexedDB — never uploaded to any server.
          </p>

          <div>
            <label
              htmlFor="upload-source-language"
              className="flex items-center gap-1.5 text-xs font-semibold text-[var(--app-text-muted)]"
            >
              <Languages className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
              Source Language
            </label>
            <select
              id="upload-source-language"
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value as 'de' | 'en')}
              className="mt-1 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-sm text-[var(--app-text)]"
            >
              <option value="de">German (Original)</option>
              <option value="en">English → Translate to German (on demand)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="upload-target-cefr"
              className="block text-xs font-semibold text-[var(--app-text-muted)]"
            >
              {sourceLanguage === 'en' ? 'Target German CEFR Level' : 'Reader Tier / Audio Level'}
            </label>
            <select
              id="upload-target-cefr"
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

          {sourceLanguage === 'en' && !hasApiKey && (
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)]/60 p-3 text-xs text-[var(--app-text)]">
              <p className="flex items-center gap-1.5 font-semibold">
                <KeyRound className="h-3.5 w-3.5 text-[var(--app-warm)]" aria-hidden="true" />
                BYOK Gemini Key needed for on-demand English → German translation
              </p>
              <Link
                to="/settings"
                onClick={onClose}
                className="mt-1 inline-block font-semibold text-[var(--app-accent-text)] underline"
              >
                Add Gemini Key in Settings
              </Link>
            </div>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-3 py-2 text-xs text-[var(--die-text)]"
            >
              {errorMsg}
            </p>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".epub,.pdf,.txt"
            aria-label="Upload EPUB, PDF, or TXT file"
            onChange={(e) => void handleFileSelected(e)}
            className="hidden"
          />

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-2 text-xs font-semibold text-[var(--app-text)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)] disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {busy ? 'Decoding locally...' : 'Choose EPUB / PDF / TXT'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
