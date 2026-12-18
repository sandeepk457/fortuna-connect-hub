
import { z } from "zod";

export const categoryIdSchema = z.string().uuid();

export const categoryStatusSchema = z.enum([
  "active",
  "inactive",
  "draft",
]);

export const categoryListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(8),
  search: z.string().trim().default(""),
  status: z.enum(["all", "active", "inactive", "draft"]).default("all"),
});

export const createCategorySchema = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(5000).default(""),
  parentId: z.string().uuid().nullable().optional(),
  status: categoryStatusSchema.default("active"),
});

export const updateCategorySchema = createCategorySchema;

export const updateCategoryStatusSchema = z.object({
  status: categoryStatusSchema,
});

export type CreateCategoryInput = z.infer<
  typeof createCategorySchema
>;

export type UpdateCategoryInput = z.infer<
  typeof updateCategorySchema
>;
