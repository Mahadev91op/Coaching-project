# Entity Relationships (Planned High-Level Model)

> **STATUS: PLANNED — Conceptual overview only. Not implemented yet.**

```mermaid
erDiagram
  TENANT ||--o{ BRANCH : owns
  TENANT ||--o{ MEMBERSHIP : has
  USER ||--o{ MEMBERSHIP : holds
  ROLE ||--o{ MEMBERSHIP : assigns
  TENANT ||--o{ COURSE : offers
  COURSE ||--o{ SUBJECT : contains
  SUBJECT ||--o{ CHAPTER : contains
  CHAPTER ||--o{ LESSON : contains
  TENANT ||--o{ BATCH : schedules
  COURSE ||--o{ BATCH : runs
  STUDENT ||--o{ ENROLMENT : enrolls
  BATCH ||--o{ ENROLMENT : includes
  STUDENT ||--o{ ATTENDANCE : logs
  BATCH ||--o{ TIMETABLE : follows
  BATCH ||--o{ ASSIGNMENT : assigns
  ASSIGNMENT ||--o{ SUBMISSION : receives
  TENANT ||--o{ TEST : administers
  TEST ||--o{ RESULT : produces
  STUDENT ||--o{ FEE : billed
  FEE ||--o{ PAYMENT : settled_by
  TENANT ||--o{ NOTIFICATION : sends
  TENANT ||--o{ AUDIT_LOG : records
```

## Key Relationship Notes

- A `USER` may hold multiple `MEMBERSHIP` rows (enabling future multi-institute login), each scoped to one `TENANT` and `ROLE`.
- `PARENTS` link to `STUDENTS` via a tenant-scoped join table (`student_parents`).
- `TEACHERS` link to `BATCHES` and `SUBJECTS` via tenant-scoped assignment tables.
- Every business record retains a direct `tenant_id` for fast, unambiguous tenant isolation.
