import { Info, X } from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';

interface InfoPopoverProps {
  buttonLabel: string;
  title: string;
  icon?: ReactNode;
  buttonClassName?: string;
  children: ReactNode;
}

export function InfoPopover({
  buttonLabel,
  title,
  icon,
  buttonClassName,
  children,
}: InfoPopoverProps) {
  const [open, setOpen] = useState(false);
  const headingId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={
          buttonClassName ??
          'inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] transition-colors hover:bg-[var(--app-surface-alt)]'
        }
      >
        {icon ?? <Info className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />}
        <span>{buttonLabel}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={headingId}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 text-[var(--app-text)] shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--app-border)] pb-3">
              <h3 id={headingId} className="text-base font-bold">
                {title}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={`Close ${title}`}
                className="rounded-lg p-1 text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)] hover:text-[var(--app-text)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 text-sm">{children}</div>
          </div>
        </div>
      )}
    </>
  );
}
