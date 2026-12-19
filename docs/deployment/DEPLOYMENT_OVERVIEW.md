# Deployment Overview

> **STATUS: PLANNED — No live cloud deployments exist yet.**

- **Web (`student-web`, `admin-web`):** Deployable to Vercel, Docker containers, or Node.js hosting.
- **API (`apps/api`):** Deployable as a containerized Node.js service (Docker) or managed platform service.
- **Mobile (`apps/mobile`):** EAS Build + Google Play / Apple App Store pipelines (future).
- **Database:** Managed PostgreSQL (Neon-compatible) with separate dev/staging/prod databases.
- **Storage:** Cloudflare R2 buckets per environment.
