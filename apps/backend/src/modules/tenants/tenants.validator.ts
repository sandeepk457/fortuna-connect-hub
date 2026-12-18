
import { z } from "zod";

export const createTenantSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid tenant slug"),
});

export const updateTenantSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid tenant slug"),
});

export const updateTenantStatusSchema = z.object({
  status: z.enum(["active", "inactive", "suspended"]),
});

export const tenantIdSchema = z.string().uuid();

export const tenantListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(150).default(""),
  status: z
    .enum(["all", "active", "inactive", "suspended"])
    .default("all"),
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;
export type TenantListQueryInput = z.infer<typeof tenantListQuerySchema>;
