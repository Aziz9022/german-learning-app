import {
  BookOpen,
  Compass,
  Flame,
  GraduationCap,
  HelpCircle,
  Home,
  Layers,
  Menu,
  MessageSquare,
  Palette,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { getThemeMeta, THEME_OPTIONS } from '../lib/theme';
import { useAppState } from './AppStateContext';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: typeof Home;
  mobilePrimary?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', shortLabel: 'Home', icon: Home, mobilePrimary: true },
  { to: '/courses', label: 'Courses', shortLabel: 'Courses', icon: Compass, mobilePrimary: true },
  { to: '/flashcards', label: 'Flashcards', shortLabel: 'Cards', icon: Layers, mobilePrimary: true },
  { to: '/grammar', label: 'Grammar Lab', shortLabel: 'Grammar', icon: BookOpen, mobilePrimary: true },
  { to: '/quizzes', label: 'Quizzes', shortLabel: 'Quizzes', icon: HelpCircle },
  { to: '/dictionary', label: 'Dictionary', shortLabel: 'Dict', icon: Search },
  { to: '/practice', label: 'Tutor & STT', shortLabel: 'Tutor', icon: MessageSquare },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings, mobilePrimary: true },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { state, setTheme } = useAppState();
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  // Auto-close mobile drawers whenever route changes or Escape is pressed
  useEffect(() => {
    setMobileMenuOpen(false);
    setThemeMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen && !themeMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setThemeMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, themeMenuOpen]);

  const activeTheme = getThemeMeta(state.settings.theme);

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)] transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--app-accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-6 lg:flex"
      >
        <div className="mb-6 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--app-accent)] text-white shadow-xs">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-[var(--app-text)]">
              German Learning App
            </span>
            <span className="block text-xs font-medium text-[var(--app-text-muted)]">
              A1–C2 Study Studio
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-accent)]',
                    isActive
                      ? 'bg-[var(--app-accent-soft)] font-semibold text-[var(--app-accent-text)]'
                      : 'text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)] hover:text-[var(--app-text)]',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-4 space-y-2.5 border-t border-[var(--app-border)] pt-4">
          <div className="flex items-center justify-between rounded-xl bg-[var(--app-warm-soft)] px-3 py-2 text-xs font-semibold text-[var(--app-text)]">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[var(--app-warm)]" aria-hidden="true" />
              Daily Streak
            </span>
            <span>
              {state.stats.streakDays} {state.stats.streakDays === 1 ? 'day' : 'days'}
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setThemeMenuOpen((o) => !o)}
              aria-expanded={themeMenuOpen}
              aria-label="Switch color theme"
              className="flex w-full items-center justify-between rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--app-text)] transition-colors hover:opacity-90"
            >
              <span className="inline-flex items-center gap-2">
                <Palette className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
                Theme: {activeTheme.shortLabel}
              </span>
              <span className="flex gap-1" aria-hidden="true">
                {activeTheme.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="h-2.5 w-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
            </button>

            {themeMenuOpen && (
              <div
                role="menu"
                aria-label="Theme quick switcher"
                className="absolute bottom-full left-0 right-0 z-40 mb-2 space-y-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-1.5 shadow-lg"
              >
                {THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={state.settings.theme === t.id}
                    onClick={() => {
                      setTheme(t.id);
                      setThemeMenuOpen(false);
                    }}
                    className={[
                      'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors',
                      state.settings.theme === t.id
                        ? 'bg-[var(--app-accent-soft)] font-semibold text-[var(--app-accent-text)]'
                        : 'text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]',
                    ].join(' ')}
                  >
                    <span>{t.label}</span>
                    <span className="flex gap-1" aria-hidden="true">
                      {t.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-2.5 w-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--app-accent)] text-white">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-bold tracking-tight text-[var(--app-text)] sm:text-base">
            German Learning App
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--app-warm-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--app-text)]">
            <Flame className="h-3.5 w-3.5 text-[var(--app-warm)]" aria-hidden="true" />
            {state.stats.streakDays}d
          </span>
          <button
            type="button"
            onClick={() => setThemeMenuOpen((o) => !o)}
            aria-label="Switch color theme"
            aria-expanded={themeMenuOpen}
            className="rounded-lg border border-[var(--app-border)] p-2 text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
          >
            <Palette className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setThemeMenuOpen(false);
              setMobileMenuOpen((open) => !open);
            }}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="rounded-lg border border-[var(--app-border)] p-2 text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      {/* Mobile Backdrop & Theme Quick Switcher */}
      {themeMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setThemeMenuOpen(false)}
            className="fixed inset-0 top-[57px] z-40 bg-black/35 backdrop-blur-[2px] lg:hidden"
          />
          <div className="fixed inset-x-3 top-[66px] z-50 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 shadow-2xl lg:hidden">
            <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--app-text-muted)]">
              Choose Theme
            </p>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    setThemeMenuOpen(false);
                  }}
                  className={[
                    'flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold',
                    state.settings.theme === t.id
                      ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]'
                      : 'border-[var(--app-border)] text-[var(--app-text)]',
                  ].join(' ')}
                >
                  <span>{t.shortLabel}</span>
                  <span className="flex gap-1" aria-hidden="true">
                    {t.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Mobile Backdrop & Navigation Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-[57px] z-40 bg-black/35 backdrop-blur-[2px] lg:hidden"
          />
          <div className="fixed inset-x-3 top-[66px] z-50 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-2xl lg:hidden">
            <nav aria-label="Mobile drawer navigation" className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      [
                        'flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                        isActive
                          ? 'bg-[var(--app-accent-soft)] font-semibold text-[var(--app-accent-text)]'
                          : 'text-[var(--app-text-muted)] hover:bg-[var(--app-surface-alt)] hover:text-[var(--app-text)]',
                      ].join(' ')
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-5xl px-4 pb-24 pt-6 focus:outline-none sm:px-6 lg:px-8 lg:pb-12"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--app-border)] bg-[var(--app-surface)] py-1.5 lg:hidden"
      >
        {NAV_ITEMS.filter((item) => item.mobilePrimary).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium',
                  isActive
                    ? 'font-semibold text-[var(--app-accent-text)]'
                    : 'text-[var(--app-text-muted)]',
                ].join(' ')
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
