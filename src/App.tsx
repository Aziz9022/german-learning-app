import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/AppShell';
import { AppStateProvider } from './app/AppStateContext';

const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const CoursesPage = lazy(() =>
  import('./features/courses/CoursesPage').then((m) => ({ default: m.CoursesPage })),
);
const FlashcardsPage = lazy(() =>
  import('./features/flashcards/FlashcardsPage').then((m) => ({ default: m.FlashcardsPage })),
);
const DictionaryPage = lazy(() =>
  import('./features/dictionary/DictionaryPage').then((m) => ({ default: m.DictionaryPage })),
);
const GrammarPage = lazy(() =>
  import('./features/grammar/GrammarPage').then((m) => ({ default: m.GrammarPage })),
);
const StoriesPage = lazy(() =>
  import('./features/stories/StoriesPage').then((m) => ({ default: m.StoriesPage })),
);
const QuizzesPage = lazy(() =>
  import('./features/quizzes/QuizzesPage').then((m) => ({ default: m.QuizzesPage })),
);
const PracticePage = lazy(() =>
  import('./features/practice/PracticePage').then((m) => ({ default: m.PracticePage })),
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]"
    >
      Loading study module...
    </div>
  );
}

export function AppRoutes() {
  return (
    <AppShell>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/flashcards" element={<FlashcardsPage />} />
          <Route path="/dictionary" element={<DictionaryPage />} />
          <Route path="/grammar" element={<GrammarPage />} />
          <Route path="/stories" element={<StoriesPage />} />
          <Route path="/quizzes" element={<QuizzesPage />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <AppRoutes />
    </AppStateProvider>
  );
}
