import { sql, eq } from "drizzle-orm";
import { createDbClient } from "./client.js";
import * as schema from "./schema/index.js";

/**
 * Adds `thumbnail_url` column and populates high-res course cover images in Neon DB.
 */
async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const db = createDbClient(databaseUrl);

  await db.execute(
    sql.raw(`ALTER TABLE courses ADD COLUMN IF NOT EXISTS thumbnail_url text`),
  );

  const allCourses = await db.select().from(schema.courses);
  for (const c of allCourses) {
    let url =
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80";
    if (c.title.includes("Data Structures")) {
      url =
        "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80";
    } else if (c.title.includes("Database")) {
      url =
        "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80";
    } else if (c.title.includes("System Design")) {
      url =
        "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80";
    } else if (c.title.includes("Full-Stack")) {
      url =
        "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80";
    }

    await db
      .update(schema.courses)
      .set({ thumbnailUrl: url })
      .where(eq(schema.courses.id, c.id));
  }

  console.info(`Updated thumbnail_url for ${allCourses.length} courses in Neon DB.`);
}

main().catch((err) => {
  console.error("Thumbnail migration failed:", err);
  process.exit(1);
});
