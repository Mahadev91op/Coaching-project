# Environment Variables Reference

| Variable                                                                                            | Scope                                           | Purpose                                                   |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------- |
| `NODE_ENV`                                                                                          | Server                                          | Runtime environment (`development`, `test`, `production`) |
| `LOG_LEVEL`                                                                                         | Server                                          | Logger threshold (`debug`, `info`, `warn`, `error`)       |
| `NEXT_PUBLIC_STUDENT_WEB_URL`                                                                       | Public (Web)                                    | Student web app origin                                    |
| `NEXT_PUBLIC_ADMIN_WEB_URL`                                                                         | Public (Web)                                    | Admin web app origin                                      |
| `NEXT_PUBLIC_API_URL`                                                                               | Public (Web)                                    | Backend API base URL                                      |
| `EXPO_PUBLIC_API_URL`                                                                               | Public (Mobile)                                 | Backend API base URL for mobile                           |
| `API_PORT` / `API_HOST`                                                                             | Server                                          | Hono HTTP bind port and host                              |
| `CORS_ALLOWED_ORIGINS`                                                                              | Server                                          | Comma-separated allowed browser origins                   |
| `DATABASE_URL`                                                                                      | Server-only                                     | Pooled PostgreSQL/Neon connection string                  |
| `DATABASE_DIRECT_URL`                                                                               | Server-only                                     | Direct PostgreSQL connection string for migrations        |
| `BETTER_AUTH_SECRET`                                                                                | Server-only                                     | Auth signing secret (min 32 random chars)                 |
| `BETTER_AUTH_URL`                                                                                   | Server                                          | Better Auth base URL                                      |
| `STORAGE_PROVIDER`                                                                                  | Server                                          | Storage adapter key (`r2`)                                |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_BASE_URL` | Server-only                                     | Cloudflare R2 S3-compatible credentials and bucket        |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`                                 | Server-only (key ID may be passed per checkout) | Razorpay order & webhook verification                     |
| `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`                          | Server-only                                     | Email notification provider config                        |
| `YOUTUBE_API_KEY`                                                                                   | Server-only (Optional)                          | Future metadata lookup                                    |
| `GOOGLE_DRIVE_API_KEY`                                                                              | Server-only (Optional)                          | Future metadata validation                                |
| `SENTRY_DSN`, `OTEL_EXPORTER_OTLP_ENDPOINT`                                                         | Server-only (Optional)                          | Future observability endpoints                            |

> **Security rule:** Never place database URLs, auth secrets, Razorpay secret keys, or R2 secret keys under `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*`.
