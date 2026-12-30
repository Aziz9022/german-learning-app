# Stories Feature (`/stories`)

Graded A1–C2 German Stories Reader with client-side EPUB/PDF/TXT import and BYOK custom story generation.

## Components & Modules
- `StoriesPage.tsx`: Compact dropdown library toolbar (`Level`, `Genre`, `Source`, `+ Add Story`), lazy sharded story loading (`public/data/stories/`), and collapsible library list.
- `StoryReader.tsx`: Interlinear word-by-word glossing (`Off` | `Tap/Hover` | `Interlinear`), offline `vocab.json` gloss popover + `Save to Flashcards`, tiered TTS (`A1–A2` sentence-by-sentence Auto-Advance vs `B1–C2` paragraph play + Highlight-to-Read), hidden-by-default paragraph translations (`Show EN`), Key Vocab/Idioms, and 3-question comprehension quizzes.
- `CustomStoryModal.tsx`: BYOK Gemini custom story generator (stored locally in IndexedDB).
- `src/lib/storyGloss.ts`: Punctuation-preserving tokenizer and offline `vocab.json` + inflection/function-word gloss lookup.
- `src/lib/storyImporter.ts`: Client-side `.epub` (`fflate`), text-based `.pdf` (`pdfjs-dist` with scanned-PDF warning), and `.txt` parser.
- `src/lib/storyDb.ts`: IndexedDB persistence (`de_stories_db_v1`) for local uploaded/AI stories and reading progress.
