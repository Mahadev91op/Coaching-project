# Email & Notification Integration

> **STATUS: PLANNED — Adapter placeholder exists at `apps/api/src/integrations/email/`. Not implemented yet.**

- Abstract email delivery behind a provider interface (e.g., Resend-compatible or SMTP) so providers can change without altering domain modules.
- In local development (`EMAIL_PROVIDER=console`), log email intents safely without sending real messages.
- Support future push notifications (Expo Notifications for mobile) and in-app notifications scoped to `tenantId`.
- Never include sensitive secrets or raw passwords in notification templates.
