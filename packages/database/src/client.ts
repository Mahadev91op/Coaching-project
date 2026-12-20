import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema/index.js";

const MAX_DB_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 350;

/**
 * Resilient fetch wrapper for Neon HTTP driver.
 * Automatically retries transient network / cold-start wakeup failures
 * when Neon compute resumes from auto-suspend.
 */
neonConfig.fetchFunction = async (
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1],
) => {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_DB_RETRIES; attempt += 1) {
    try {
      const response = await fetch(input, init);
      if (response.status >= 500 && attempt < MAX_DB_RETRIES - 1) {
        await new Promise((resolve) => setTimeout(resolve, BASE_RETRY_DELAY_MS * (attempt + 1)));
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < MAX_DB_RETRIES - 1) {
        await new Promise((resolve) => setTimeout(resolve, BASE_RETRY_DELAY_MS * (attempt + 1)));
        continue;
      }
    }
  }
  throw lastError;
};

/**
 * Create a Drizzle ORM client backed by Neon serverless HTTP driver.
 * Server-only — never import in browser client components or apps/mobile.
 */
export function createDbClient(databaseUrl: string) {
  if (!databaseUrl || databaseUrl.includes("USER:PASSWORD@HOST")) {
    throw new Error(
      "DATABASE_URL is missing or still uses the example placeholder. Configure your real Neon connection string in .env.",
    );
  }
  const sql = neon(databaseUrl);
  return drizzle(sql, { schema });
}

export type DatabaseClient = ReturnType<typeof createDbClient>;
