# Workflow: Code Review

1. Check git diff scope matches the requested task without unrelated edits.
2. Review against `.agent/rules/20-code-review-rules.md`.
3. Verify shared package DAG has no circular or server-to-client leaks.
4. Verify tests cover happy paths, validation errors, and cross-tenant denial.
5. Confirm formatting, linting, typechecking, tests, and builds actually passed.
6. Confirm documentation accurately reflects what is implemented vs. `PLANNED`.
