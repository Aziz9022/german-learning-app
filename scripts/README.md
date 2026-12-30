# Build-Time Data Scripts

This directory holds the Node.js / TypeScript build-time ingestion pipeline:

- `build-data.ts` — Main entrypoint (`npm run build:data`), reading `notes2-markdown-2026-12-29/` strictly read-only, merging curated C1/C2 packs, tagging CEFR levels (`A1`–`C2`), and emitting `public/data/` and `public/assets/`.
- `lib/parsers.ts` — Pure parsing, gender/article normalization, dead `.html` link stripping, decorative `.webp` icon filtering, `note6` filename metadata extraction, and `notes3` Answer Key cloze drill extraction.
- `lib/cefrTagger.ts` — Deterministic `A1`–`C2` level estimation for existing vocabulary and lessons.
- `lib/parsers.test.ts` — Vitest unit tests covering anomalies (`Airy-fairy`, en-dashes, stray bolding, mixed gender labels, dead HTML stripping, cloze drills) and CEFR tagging / C1–C2 packs.
- `data/c1C2VocabSeed.ts`, `data/c1C2LessonsSeed.ts`, `data/c1C2QuizzesSeed.ts` — Curated C1/C2 vocabulary packs, advanced grammar modules, and advanced quizzes.
- `lib/botScenariosSeed.ts` — Curated zero-key preset guided tutor dialogues and grammar Q&A drills grounded in `note4`.

## Usage
```bash
npm run build:data
```
