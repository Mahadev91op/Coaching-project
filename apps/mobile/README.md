# `@devsamp/mobile`

Student Mobile App (Android & iOS) built with a single shared Expo + React Native + TypeScript codebase using Expo Router, React Native Paper, TanStack Query, and Zod.

STATUS: Foundation initialized — minimal placeholder entry screen only. No mobile features are implemented yet.

## Folder Structure

- `app/` — Expo Router file-based navigation (`_layout.tsx`, `index.tsx`).
- `features/` — Feature-oriented directories (`auth`, `home`, `learning`, `courses`, `subjects`, `chapters`, `lessons`, `live-classes`, `notes`, `assignments`, `doubts`, `tests`, `results`, `attendance`, `fees`, `payments`, `notifications`, `profile`, `settings`, `support`).
- `components/`, `constants/`, `hooks/`, `lib/`, `services/`, `store/`, `theme/`, `types/`, `utils/`, `assets/`, `tests/`.

## Commands

```bash
pnpm --filter @devsamp/mobile dev
pnpm --filter @devsamp/mobile typecheck
pnpm --filter @devsamp/mobile lint
```
