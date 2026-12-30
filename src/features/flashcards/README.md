# Flashcards Module (`src/features/flashcards/`)

- `FlashcardsPage.tsx` — Active-recall SM-2 spaced repetition studio (`/flashcards`) powered by `src/lib/sm2.ts` and `src/lib/flashcardHelpers.ts`:
  - **Smart Queue Ordering:** Prioritizes `Due Now` before `Unseen` with deterministic `Shuffle`, persists reviewed-today IDs in `de_app_v1` so navigating away and returning resumes cleanly without repeating reviewed cards, and isolates future-scheduled cards in `Practice Ahead`.
  - **Study Modes & Ergonomics:** `Flip` (with optional `der`/`die`/`das` Article-First check) and `Type-the-Answer` (with clickable Umlaut/`ß` toolbar), `DE → EN` / `EN → DE` / `Mixed` directions, Sprint goals (`10`/`20`/`50`/`All Due`) with summary & *Review Missed Cards*, **Starred** & **Tricky Words** (3+ lapses) decks, live interval previews (`10m`, `1d`, `4d`), **Undo** (`U`/`Ctrl+Z`), optional Hint & Auto-play audio, and mobile swipe gestures.
