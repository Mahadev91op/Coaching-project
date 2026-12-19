# 22 — Integrations Rules

1. Isolate every external provider behind an adapter under `apps/api/src/integrations/<provider>/`.
2. **Cloudflare R2:** Access via an S3-compatible storage abstraction interface so providers can be swapped later. Use tenant-prefixed object keys (`tenants/<tenantId>/...`).
3. **Razorpay:** Isolate order creation, verification, and webhook handling. Verify webhook signatures with timing-safe comparison and idempotent event handling.
4. **YouTube Unlisted / Live:** Validate URL formats server-side. Document and accept that unlisted links are **not DRM** and can be shared outside the platform.
5. **Google Drive Links:** Validate URL formats server-side. Document that external Drive links depend on Drive sharing permissions and do **not** provide complete content protection.
6. **Email / Notifications:** Keep provider logic abstracted so dev mode logs safely without sending real emails.
7. Never commit live API credentials or call paid production APIs from unit tests.
