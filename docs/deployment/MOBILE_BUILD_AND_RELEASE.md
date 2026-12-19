# Mobile Build and Release

> **STATUS: PLANNED — Store builds and signing certificates are not configured yet.**

- Android & iOS builds will use **Expo Application Services (EAS Build)** from `apps/mobile`.
- Keep signing keystores/certificates outside the repository.
- Maintain API backward compatibility (`/api/v1/`) because mobile users upgrade asynchronously.
