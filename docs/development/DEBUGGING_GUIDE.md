# Debugging Guide

- **Workspace package not found:** Run `pnpm install` from the root and confirm the package is listed in `pnpm-workspace.yaml`.
- **Stale types after editing a package:** Run `pnpm build` (Turborepo compiles `packages/*/dist` before checking consumers).
- **Port already in use:** Check `3000` (student-web), `3001` (admin-web), or `4000` (api).
- **API health check:** Verify `GET http://localhost:4000/health` returns `{ "success": true, "data": { "status": "ok", ... } }`.
- **Expo Metro cache issues:** Run `npx expo start -c` inside `apps/mobile`.
