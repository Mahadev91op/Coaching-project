# Integration Testing

> **STATUS: PLANNED — Database-backed integration suite will be added with `@devsamp/database` schemas.**

- Test API routes + services + Drizzle repositories against a dedicated test PostgreSQL instance.
- Verify transactions roll back cleanly on partial failures.
- Assert webhook signature verification rejects forged payloads.
