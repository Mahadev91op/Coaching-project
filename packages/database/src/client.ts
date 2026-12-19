import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema/index.js";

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
