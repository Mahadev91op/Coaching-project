# Workflow: Database Change

1. **Consult rules:** Read `07-database-drizzle-rules.md` and `docs/database/DATABASE_CONVENTIONS.md`.
2. **Verify multi-tenancy:** Confirm whether the table is tenant-owned (`tenant_id NOT NULL` indexed FK), tenant-scoped unique constraints, and soft deletion needs.
3. **Edit schema:** Update Drizzle schema files in `packages/database`.
4. **Generate migration:** Generate a versioned SQL migration and inspect the generated SQL line by line.
5. **Plan safety:** Check backward compatibility, locking impact, and rollback/forward-fix steps.
6. **Test migration:** Apply against a local dev database and verify queries/indexes.
7. **Update docs:** Update `docs/database/ENTITY_RELATIONSHIPS.md` if domains changed.
