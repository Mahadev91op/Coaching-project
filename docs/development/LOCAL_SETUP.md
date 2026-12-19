# Local Setup

## Prerequisites

- **Node.js:** `>= 20.0.0` (verified on `v26.3.0`)
- **pnpm:** `>= 9.0.0` (verified on `12.14.0`)
- **Docker (optional for future DB work):** for running local PostgreSQL via `infrastructure/docker/docker-compose.yml`.

## Setup Steps

1. Clone or open the repository root.
2. Copy `.env.example` to `.env` (safe placeholders only).
3. Install dependencies:
   ```bash
   pnpm install
   ```
4. Verify the scaffold:
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   pnpm build
   ```
5. Start development servers:
   ```bash
   pnpm dev
   ```
   - Student Web: `http://localhost:3000`
   - Admin Web: `http://localhost:3001`
   - Backend API: `http://localhost:4000/health`
   - Mobile App: Expo Dev Server (scan QR with Expo Go or launch simulator)
