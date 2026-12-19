import { Hono } from "hono";
import type { ApiSuccessResponse, HealthCheckStatus } from "@devsamp/types";
import { PLATFORM_NAME } from "@devsamp/config";

/**
 * Modular-monolith API application foundation.
 * No business logic or feature endpoints are implemented yet.
 */
export function createApp(): Hono {
  const app = new Hono();

  app.get("/health", (c) => {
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

  return app;
}
