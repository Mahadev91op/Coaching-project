# Workflow: Dependency Update

1. Identify the exact package(s) needing update and why.
2. Check compatibility with Node.js, React 19, Next.js 16, Expo SDK 58, and TypeScript.
3. Update only inside the consuming workspace(s) using `pnpm`.
4. Run `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`.
5. Check changelogs for breaking changes and update docs if conventions changed.
