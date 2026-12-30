import {
  BookOpen,
  Flame,
  GraduationCap,
  HelpCircle,
  Home,
  Layers,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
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
  { to: '/flashcards', label: 'Flashcards', shortLabel: 'Cards', icon: Layers, mobilePrimary: true },
  { to: '/grammar', label: 'Grammar & Courses', shortLabel: 'Grammar', icon: BookOpen, mobilePrimary: true },
  { to: '/quizzes', label: 'Quizzes & Cloze', shortLabel: 'Quizzes', icon: HelpCircle, mobilePrimary: true },
  { to: '/dictionary', label: 'Dictionary', shortLabel: 'Dict', icon: Search },
  { to: '/practice', label: 'Speaking & Tutor', shortLabel: 'Tutor', icon: MessageSquare },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings, mobilePrimary: true },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { state, toggleTheme } = useAppState();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDark = state.settings.theme === 'dark';

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 transition-colors dark:bg-[#111827] dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200/90 bg-white/95 px-4 py-6 backdrop-blur dark:border-slate-800 dark:bg-[#1E293B]/95 lg:flex"
      >
        <div className="mb-6 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              DeutschHub
            </span>
            <span className="block text-xs font-medium text-teal-700 dark:text-teal-300">
              German Study Studio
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
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                      : 'text-slate-700 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-4 space-y-3 border-t border-stone-200 pt-4 dark:border-slate-800">
          <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              Daily Streak
            </span>
            <span>{state.stats.streakDays} {state.stats.streakDays === 1 ? 'day' : 'days'}</span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span className="inline-flex items-center gap-2">
              {isDark ? (
                <Moon className="h-4 w-4 text-indigo-300" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-amber-600" aria-hidden="true" />
              )}
              {isDark ? 'Balanced Dark' : 'Warm Light'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">Toggle</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200/90 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-[#1E293B]/95 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
            DeutschHub
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
            <Flame className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            {state.stats.streakDays}d
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="rounded-lg border border-stone-200 p-2 text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDark ? <Moon className="h-4 w-4" aria-hidden="true" /> : <Sun className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="rounded-lg border border-stone-200 p-2 text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-0 top-[57px] z-20 border-b border-stone-200 bg-white p-3 shadow-lg dark:border-slate-800 dark:bg-[#1E293B] lg:hidden">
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
                      'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium',
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'text-slate-700 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800',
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
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-6xl px-4 pb-24 pt-6 focus:outline-none sm:px-6 lg:px-8 lg:pb-12"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-stone-200 bg-white/95 py-1.5 backdrop-blur dark:border-slate-800 dark:bg-[#1E293B]/95 lg:hidden"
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
                    ? 'text-indigo-700 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400',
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
