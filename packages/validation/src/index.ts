import { z } from "zod";

/**
 * Reusable baseline validation schemas.
 * Feature-specific schemas will live under domain subpaths as modules are built.
 */

export const uuidSchema = z.string().uuid();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const emailSchema = z.string().trim().toLowerCase().email();
