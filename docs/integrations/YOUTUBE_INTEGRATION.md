# YouTube Integration (Recorded Unlisted Videos & Live Classes)

> **STATUS: PLANNED — Adapter placeholder exists at `apps/api/src/integrations/youtube/`. Not implemented yet.**

## Planned Usage

- **Recorded lessons:** YouTube **Unlisted** video links embedded or launched from Student Web and Mobile App.
- **Live classes:** YouTube **Live** stream links scheduled per batch.
- Metadata (video ID, title, schedule, tenant/course mapping) stored in PostgreSQL; URLs validated server-side.

## Security & Content Protection Limitations (IMPORTANT)

**YouTube Unlisted links do NOT provide complete content protection or DRM:**

- Anyone who obtains the URL can share or watch it outside the DevSamp platform.
- Browser extensions and screen recorders can download or capture playback.
- Unlisted links cannot be cryptographically bound to a single enrolled student session.
- Revoking a student's access in the platform does **not** revoke a YouTube URL they already copied.

If stronger DRM, signed expiring playback tokens, or watermarking are required later, migrate to a dedicated DRM video provider behind a video abstraction layer.
