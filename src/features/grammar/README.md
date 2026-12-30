# Interactive Grammar Lab (`src/features/grammar/`)

- `GrammarPage.tsx` — Interactive A1–C2 Grammar Lab (`/grammar`) powered by `grammarUnits.json`, displaying structured rule summaries, formula tables, clickable TTS example sentences, extracted Key Vocabulary pills linking to `/dictionary?q=...`, and built-in Quick Check mini-drills.
- Includes a collapsed-by-default *"View Reference Notes / Original Diagrams"* accordion rendering linked `notes1`–`note6` and `advanced` Markdown tables and `.webp` diagrams via `react-markdown` + `remark-gfm`.
