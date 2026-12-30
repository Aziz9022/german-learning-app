# Data Pipeline Specification (`scripts/`)

## Source Archive
`notes2-markdown-2026-12-29/` is treated as **immutable** source data (~12.79 MB, 452 `.md` files across 6 collections, plus 884 `.webp` files in `assets/`).

Because `public/data/` and `public/assets/` are excluded from Git (`.gitignore`), both local production builds and the GitHub Actions deployment workflow run `npm run build:data` immediately before `npm run build`.

## Build-Time Outputs (`public/data/` & `public/assets/`)
1. `public/data/vocab.json` — Structured vocabulary extracted primarily from `notes2/`, plus conservative unambiguous entries from `note6/` and curated B2–C2 packs (`Nomen-Verb-Verbindungen`, `Konnektoren`, `Wissenschaft & Beruf`, `Redewendungen`, `Rektion`), all tagged with `cefr` (`A1`–`C2`).
2. `public/data/lessons.json` + `public/data/lessons/*.json` — Indexed and cleaned lessons from `notes1`, `notes3`, `note4`, `note5`, `note6`, plus 6 curated C1/C2 grammar reference modules (`collection: 'advanced'`), all tagged with `cefr`.
3. `public/data/quizzes.json` — Deterministic article, cloze, and MCQ questions derived from `notes2`, `notes3` exercises/answer keys, and curated C1/C2 grammar transformation/cloze/MCQ drills.
4. `public/data/botScenarios.json` — Curated preset dialogue scenarios and grammar Q&A drills derived from `note4`.
5. `public/data/data-qa-report.json` — Diagnostics listing skipped/malformed entries, stripped links, filtered decorative icons, CEFR breakdowns (`vocab`, `lessons`, `quizzes`), and counts per collection.

## Cleaning & Deterministic Enrichment Rules
- **Dead Ebook Link Stripping:** Remove or unwrap legacy `.html` / `#filepos...` anchors (5,656 found across `notes1`, `notes3`, and `note4`) while preserving human-readable link text.
- **Decorative `.webp` Icon Filtering:** Exclude repeated tiny ebook UI icons (e.g., `ae370673-check.png.webp` in `note4` and repeated bullet/callout icons in `notes3`) from lesson clutter and asset copies, while preserving substantive vocabulary tables, pronunciation lip-position charts, and verb conjugation charts in `public/assets/`.
- **Gender & Article Normalization (`notes2`):**
  - `(male)`, `(m)`, `(masculine)` → `article: "der"`, `gender: "masculine"`
  - `(female)`, `(f)`, `(feminine)` → `article: "die"`, `gender: "feminine"`
  - `(neutral)`, `(n)`, `(neuter)` → `article: "das"`, `gender: "neuter"`
  - `(plural)` → `article: "die"`, `gender: "plural"`
- **Formatting Cleanup (`notes2`):** Normalize `\xa0` non-breaking spaces, en-dashes (`–`), and stray markdown bolding (`**...**`) on headword lines; extract bolded target words in `exampleDe` for cloze quizzes; flag non-German/anomalous entries (e.g., `Airy-fairy`) in `data-qa-report.json`.
- **PDF Layout Normalization (`note5` & `note6`):** Conservatively clean obvious soft-wrap/page-marker artifacts where safe without altering meaning, and surface `note6` as structured topic sheets.
