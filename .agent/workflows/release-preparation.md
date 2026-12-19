# Workflow: Release Preparation

1. Confirm clean git status and up-to-date `main` branch.
2. Verify all CI checks pass (`format:check`, `lint`, `typecheck`, `test`, `build`).
3. Review environment variable additions against production secret manager.
4. Review pending database migrations and confirm rollback/forward-fix plan.
5. Update `CHANGELOG.md` and version tags following Semantic Versioning.
6. Obtain explicit approval before deploying or triggering mobile store builds.
