# Changelog

All notable changes to this project will be documented in this file.

## [1.8.0] - 2026-12-30
### Added
- **German Stories Reader (`/stories`):** Sharded `A1`–`C2` graded story library (`public/data/stories/`), Interlinear word-by-word glossing (`Off` | `Tap/Hover` | `Interlinear`) backed by priority core glosses + `vocab.json` + word popover `Save to Flashcards`, optional **Smart Gloss (AI)** BYOK paragraph caching (`IndexedDB`), clear `Show Paragraph EN` / `Hide Interlinear` toggles, tiered TTS (`A1–A2` sentence-by-sentence Auto-Advance vs `B1–C2` paragraph playback + Highlight-to-Read), local browser IndexedDB **My Library** importer for `.epub` (`fflate`), `.pdf` (`pdfjs-dist` with scanned-PDF detection), and `.txt` (supporting `German (Original)` or on-demand `English → Translate to German`), BYOK Custom Story Generator modal, and `scripts/generate-stories.ts` batch generator.

## [1.7.0] - 2026-12-30
### Added
- **Live AI German Tutor (BYOK) in `/practice`:** Added `src/lib/aiTutor.ts`, `src/lib/geminiLive.ts`, and `src/features/practice/AiTutorPanel.tsx` supporting scenario-grounded + Tricky/Starred-vocab-aware Free-Flow Chat + Audio (`gemini-3.5-flash-lite` / `gemini-3.8-flash` with collapsible *Coach Tips*, STT mic input, and *Summarize & Save Vocab*) plus Real-Time Live Voice Calls via Gemini Live WebSocket (`gemini-live-1` / `gemini-4-live`, `16 kHz` mic PCM, `24 kHz` gapless audio playback, barge-in, and automatic fallback).

## [1.6.0] - 2026-12-30
### Added
- **Flashcards Active-Recall & Smart Queue Upgrade:** Added `src/lib/flashcardHelpers.ts`, non-repeating `flashcardSession` tracking in `de_app_v1`, `Practice Ahead` / `Starred` / `Tricky Words` decks, `Flip` vs. `Type-the-Answer` (with Umlaut/`ß` toolbar), `DE → EN`/`EN → DE`/`Mixed` directions, noun Article-First challenge, live SM-2 interval previews (`10m`/`1d`/`4d`), **Undo** (`U`/`Ctrl+Z`), sprint goals + summary with *Review Missed Cards*, Hint & Auto-play audio toggles, and mobile swipe gestures.

## [1.5.0] - 2026-12-30
### Added
- **Optional Gemini Prebuilt Voice TTS (BYOK):** Added `src/lib/geminiTts.ts`, separate browser-only API key persistence (`de_app_gemini_key_v1`, excluded from JSON backups), dynamic `/v1beta/voices` + curated prebuilt fallback list, `gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts` model selector, audio caching, automatic fallback to local Web Speech API (`de-DE`) with non-blocking toast notice (`AppShell.tsx`), and active-voice badge in `PracticePage.tsx`.

## [1.4.0] - 2026-12-30
### Added
- **Phase 8 JSON-Only Pipeline & `note6` Topics (`public/data/topics.json`):** Extracted 158 thematic dictionary sets and 303 `category: "topic"` entries (`House`, `Food`, `Shopping`, `Sports`, `Professions`, `Science`, `Numbers`, etc.) into `vocab.json` + `topics.json`; wired **"Browse by Topic"** into `DictionaryPage.tsx` and `Topics` deck into `FlashcardsPage.tsx`.
- **Inline 4-Step Course Player (`src/features/courses/CoursePlayer.tsx`):** Opening any module in `/courses` now plays `1. Learn → 2. Vocab Sprint → 3. Role-Play → 4. Checkpoint Quiz` directly in-page with optional deep links.
- **Hideable Side Panels & Nav Polish:** Added **"Hide Units"** toggle in `GrammarPage.tsx`, **"Hide Scenarios"** toggle in `PracticePage.tsx`, **"Hide Tracks"** toggle in `CoursesPage.tsx`, desktop navigation mode switcher (`Sidebar` / `Top Nav` / `Hide` with floating restore pill) in `AppShell.tsx`, and crisp backdrop overlays + route auto-close on mobile.

### Changed
- Excluded raw `.md` lessons and raw ebook `.webp` assets from `public/` and `dist/` (`scripts/build-data.ts`); replaced raw reference viewer in `GrammarPage.tsx` with synthesized *"Extra Examples & Notes"* (`scripts/data/grammarUnitNotesSeed.ts`).

## [1.3.0] - 2026-12-30
### Added
- **Phase 7C Interactive Grammar Lab (`/grammar`):** Replaced raw Markdown dump with CEFR-tabbed interactive `GrammarUnit` study cards (rule explanation, formula table, TTS examples, Key Vocabulary `/dictionary?q=` links, and Quick Checks) plus a collapsed-by-default *"View Reference Notes / Original Diagrams"* accordion for original `notes1`–`note6` lessons and `.webp` diagrams.
- **Guided Courses (`/courses`):** Added 6 CEFR tracks (`A1`–`C2`, 24 modules) chaining Grammar, Flashcards, Role-Play, and Quizzes with progress bars and *"Continue Next Step"* deep links.
- **Domain Tutor Bot Overhaul (`/practice`):** Added collapsible Domain Track + CEFR filters across 49 scenarios, English translations hidden by default per message (with per-message toggle and Tutor Options override), inline clickable `keyPhrases` badges, scenario completion tracking, and a collapsible *"Session Vocab Learned"* summary.

### Removed
- Superseded Phase 5 `scripts/lib/botScenariosSeed.ts` (replaced by `scripts/data/botScenarios/`).

## [1.2.0] - 2026-12-30
### Changed
- **Phase 7B Rebrand & UI Polish:** Rebranded all user-facing strings, HTML title, backup filenames, and docs from `DeutschHub` to **German Learning App**.
- **4-Theme System:** Replaced binary light/dark scheme with 4 eye-friendly CSS variable palettes (`paper` default, `forest`, `slate`, `terracotta`), harmonized `der`/`die`/`das` article tokens, added header quick-switcher + Settings picker cards, and migrated legacy `'light'`/`'dark'` backups automatically.
- **Decluttered Layouts:** Added reusable `CollapsibleFilters` and `InfoPopover` components (`src/components/ui/`) across `DashboardPage`, `FlashcardsPage`, `DictionaryPage`, and `QuizzesPage`, plus URL query param support (`?deck=`, `?cefr=`, `?mode=`, `?q=`) and a `/courses` navigation item.

## [1.1.0-dev] - 2026-12-30
### Added
- **Phase 7A Deep Content Expansion:** Added 236 A1–C2 phrases & C2 rhetoric/precision entries (`2,924` total vocab), 24 interactive Grammar Units (`scripts/data/grammarUnitsSeed.ts`), 6 CEFR Guided Course tracks / 24 modules (`scripts/data/coursesSeed.ts`), and 49 multi-turn domain Tutor Scenarios (`scripts/data/botScenarios/`) with `keyPhrases`.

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
