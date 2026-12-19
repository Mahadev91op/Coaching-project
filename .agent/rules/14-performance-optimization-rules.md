# 14 — Performance Optimization Rules

1. Measure before optimizing. Never add speculative complexity without profiling or concrete query evidence.
2. **Database:** Index `tenant_id` and common composite filter/sort columns; paginate every list query; avoid `N+1` queries.
3. **Web (Next.js):** Prefer Server Components to minimize client JavaScript bundles; lazy-load heavy components (editors, charts, video players).
4. **Mobile (Expo):** Virtualize long lists (`FlatList` / `FlashList`); avoid unnecessary re-renders on list rows.
5. **TanStack Query:** Configure sensible `staleTime`, avoid over-fetching, and invalidate targeted query keys after mutations.
6. **Assets:** Optimize images and keep media files out of the relational database (store binaries in R2 via signed URLs).
