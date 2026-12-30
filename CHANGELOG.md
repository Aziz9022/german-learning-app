# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-12-30
### Added
- Phase 6 route-level `React.lazy` + `Suspense` code-splitting in `src/App.tsx` (splitting `react-markdown` and feature bundles cleanly).
- Accessibility polish: skip-to-main-content link in `AppShell.tsx` and `Escape` key handling on confirmation dialogs in `SettingsPage.tsx`.
- Automated GitHub Pages CI/CD workflow in `.github/workflows/deploy.yml`.
- Updated `README.md` with complete GitHub Pages deployment instructions.

### Removed
- Unused `src/features/shared/UpcomingPhasePage.tsx` placeholder.

## [0.6.0] - 2026-12-30
### Added
- Phase 5 Tiered `A1`–`C2` Guided Tutor Bot scenarios (`12` zero-key dialogues in `scripts/lib/botScenariosSeed.ts` / `botScenarios.json`).
- Speaking Practice & Guided Tutor Bot (`/practice` in `PracticePage.tsx`) with CEFR filtering, quick replies, hint toggles, local TTS on bot messages, `SpeechRecognition` (`de-DE`) STT, similarity scoring, and text-input fallback (`src/lib/stt.ts`, `src/lib/practiceHelpers.ts`).
- Phase 5 tests (`practiceHelpers.test.ts`, `PracticePage.test.tsx`) and module READMEs.

## [0.5.0] - 2026-12-30
### Added
- Phase 4 Grammar & Course Reader (`/grammar`) with `react-markdown` + `remark-gfm`, base-safe `.webp` rendering with fallback boxes, collection & `A1`–`C2` CEFR filters, title search, bookmarks, and completion toggles.
- Phase 4 Quizzes & Fill-in-the-Blanks (`/quizzes`) with Article Blitz, Fill-in-the-Blank, Multiple Choice, and Mixed modes, `A1`–`C2` CEFR filters, `5`/`10`/`20` round lengths, preserved wrong input, and *Retry missed items*.
- `A1`–`C2` CEFR filter pills and badges added to Flashcards (`/flashcards`) and Dictionary (`/dictionary`).
- Phase 4 tests (`GrammarPage.test.tsx`, `QuizzesPage.test.tsx`) and module READMEs.

## [0.4.1] - 2026-12-30
### Added
- Phase 3.5 C1/C2 Data & Content Upgrade: CEFR tagging (`A1`–`C2`) across `vocab.json`, `lessons.json`, and `quizzes.json` (`scripts/lib/cefrTagger.ts`).
- Curated B2–C2 vocabulary & expression packs (`scripts/data/c1C2VocabSeed.ts`: Nomen-Verb-Verbindungen, Konnektoren, Wissenschaft & Beruf, Redewendungen, Rektion).
- 6 structured C1/C2 grammar reference modules (`scripts/data/c1C2LessonsSeed.ts`) and advanced C1/C2 quizzes (`scripts/data/c1C2QuizzesSeed.ts`).
- CEFR breakdown added to `data-qa-report.json`.

## [0.4.0] - 2026-12-30
### Added
- Phase 3 Flashcards (`/flashcards`) with SM-2 spaced repetition (`src/lib/sm2.ts`), deck/category + `Due Now` filters, keyboard flip & rating shortcuts, `der`/`die`/`das` color badges, and TTS playback.
- Phase 3 Internal Dictionary (`/dictionary`) with ranked client-side search (`src/lib/dictionarySearch.ts`), `note6` topic matching, type/gender filters, pagination, TTS, and safe external lookup links.
- Phase 3 unit and component tests (`sm2.test.ts`, `dictionarySearch.test.ts`, `FlashcardsPage.test.tsx`, `DictionaryPage.test.tsx`) and module READMEs.

## [0.3.0] - 2026-12-30
### Added
- Phase 2 App Shell, Warm Light / Balanced Dark theme, responsive desktop + mobile navigation (`src/app/AppShell.tsx`), and state management (`src/app/AppStateContext.tsx`).
- Local persistence (`de_app_v1`) with schema-validated JSON Export/Import and Reset modals (`src/lib/storage.ts`).
- Web Speech API TTS service (`src/lib/tts.ts`) with dynamic `de-*` voice listing, fallback guidance, rate/pitch controls, and Test Voice in `SettingsPage.tsx`.
- Dashboard (`DashboardPage.tsx`) with real corpus totals, study metrics, and onboarding empty state.
- Phase 2 unit/component tests and module READMEs.

## [0.2.0] - 2026-12-30
### Added
- Phase 1 build-time data ingestion pipeline (`scripts/build-data.ts`, `scripts/lib/parsers.ts`, `scripts/lib/botScenariosSeed.ts`, `src/types/content.ts`).
- Generated datasets in `public/data/` (`vocab.json`, `lessons.json`, `lessons/*.json`, `quizzes.json`, `botScenarios.json`, `data-qa-report.json`) and substantive `.webp` assets in `public/assets/`.
- Parser unit tests in `scripts/lib/parsers.test.ts` (8 tests).

## [0.1.0] - 2026-12-30
### Added
- Phase 0 project scaffold: React, TypeScript, Vite, Tailwind CSS, `lucide-react`, `react-router-dom` (`HashRouter`), Vitest, and ESLint.
- Git repository initialization with `.gitignore` excluding build outputs and generated data artifacts.
- Project documentation suite (`AGENTS.md`, `docs/SPEC.md`, `README.md`, `PROJECT_STATUS.md`, `docs/ARCHITECTURE.md`, `docs/DATA_PIPELINE.md`, `scripts/README.md`).
- Dynamic GitHub Pages `base` path configuration in `vite.config.ts`.
