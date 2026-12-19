# 19 — Git Commit Rules

1. Use **Conventional Commits** format: `<type>(<scope>): <imperative summary>`.
2. Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `security`, `revert`.
3. Recommended scopes: `monorepo`, `student-web`, `admin-web`, `mobile`, `api`, `database`, `auth`, `ui-web`, `ui-mobile`, `shared`, `docs`.
4. Keep commits atomic and focused on one logical change.
5. Never commit `.env` files, build artifacts, `node_modules/`, or unrelated edits to `Files/`.
6. Never force-push shared branches (`main`, `develop`) without explicit maintainer approval.
