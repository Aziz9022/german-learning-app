# Guided Courses Module

Structured CEFR tracks (`A1`–`C2`, 24 modules) loaded from `public/data/courses.json`.
- `CoursesPage.tsx` renders track progress cards and launches modules directly inside `CoursePlayer.tsx` (with a hideable CEFR Track bar).
- `CoursePlayer.tsx` provides an inline 4-step guided flow (`1. Learn → 2. Vocab Sprint → 3. Role-Play → 4. Checkpoint Quiz`) with optional deep links to standalone tools and local completion persisted via `de_app_v1`.
