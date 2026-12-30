import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface CollapsibleFiltersProps {
  label?: string;
  summary?: string;
  activeCount?: number;
  onReset?: () => void;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function CollapsibleFilters({
  label = 'Filters',
  summary,
  activeCount = 0,
  onReset,
  defaultOpen = false,
  children,
}: CollapsibleFiltersProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--app-text)] hover:text-[var(--app-accent-text)] sm:text-sm"
        >
          <SlidersHorizontal className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
          <span>{label}</span>
          {activeCount > 0 && (
            <span className="rounded-full bg-[var(--app-accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--app-accent-text)]">
              {activeCount} active
            </span>
          )}
          {summary && !open && (
            <span className="hidden text-xs font-normal text-[var(--app-text-muted)] sm:inline">
              · {summary}
            </span>
          )}
          {open ? (
            <ChevronUp className="h-4 w-4 text-[var(--app-text-muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--app-text-muted)]" aria-hidden="true" />
          )}
        </button>

        {activeCount > 0 && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--app-accent-text)] hover:bg-[var(--app-surface-alt)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      {open && (
        <div className="space-y-3 border-t border-[var(--app-border)] px-4 py-3.5">
          {children}
        </div>
      )}
    </section>
  );
}
