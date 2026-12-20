import { Hono } from "hono";
import { cors } from "hono/cors";
import { sql } from "drizzle-orm";
import { createDbClient } from "@devsamp/database";
import type { ApiSuccessResponse, HealthCheckStatus } from "@devsamp/types";
import { PLATFORM_NAME } from "@devsamp/config";
import { createStudentPortalRoutes } from "./modules/student-portal/student-portal.routes.js";
import { createAdminErpRoutes } from "./modules/admin-erp/admin-erp.routes.js";

/**
 * Modular-monolith API application.
 * Serves `/health` plus live Neon PostgreSQL student portal endpoints under `/api/v1`.
 */
export function createApp(): Hono {
  const app = new Hono();

  app.use(
    "*",
    cors({
      origin: "*",
      allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization", "x-tenant-code", "x-user-id", "x-course-id"],
    }),
  );

  app.get("/health", async (c) => {
    const checkDb = c.req.query("db") === "1";
    if (checkDb && process.env.DATABASE_URL) {
      const db = createDbClient(process.env.DATABASE_URL);
      await db.execute(sql`SELECT 1`);
    }
    const payload: ApiSuccessResponse<HealthCheckStatus> = {
      success: true,
      data: {
        status: "ok",
        service: `${PLATFORM_NAME} API`,
        timestamp: new Date().toISOString(),
      },
    };
    return c.json(payload);
  });

  app.route("/api/v1", createStudentPortalRoutes());
  app.route("/api/v1/admin", createAdminErpRoutes());

  app.onError((err, c) => {
    console.error("API Error:", err);
    return c.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: err.message || "Unexpected server error.",
        },
      },
      500,
    );
  });

  return app;
}
