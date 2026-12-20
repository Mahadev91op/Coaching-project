export const DEFAULT_BATCHES = [
  "CS Foundation — Batch A",
  "CS Foundation — Batch B",
  "Backend Mastery — Batch A",
  "Full-Stack Next.js — Batch A",
  "System Design — Weekend Batch",
] as const;

/**
 * Build a deduplicated list of selectable batches from existing DB student records
 * plus the institute's standard batches. Never requires free-text typing.
 */
export function getAvailableBatches(
  students?: Array<{ batchName?: string | null }>,
): string[] {
  const set = new Set<string>(DEFAULT_BATCHES);
  for (const s of students ?? []) {
    const trimmed = s.batchName?.trim();
    if (trimmed) set.add(trimmed);
  }
  return Array.from(set);
}
