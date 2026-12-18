
import { z } from "zod";

const productStatusSchema = z.enum([
  "active",
  "inactive",
  "draft",
]);

const optionalUuidSchema = z
  .string()
  .uuid("Invalid category ID")
  .nullable()
  .optional();

export const createProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, "SKU is required")
    .max(64, "SKU cannot exceed 64 characters"),

  name: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .max(200, "Product name cannot exceed 200 characters"),

  description: z
    .string()
    .trim()
    .max(10000)
    .optional()
    .default(""),

  brand: z
    .string()
    .trim()
    .max(100)
    .optional()
    .default(""),

  categoryId: optionalUuidSchema,

  barcode: z
    .string()
    .trim()
    .max(100)
    .optional()
    .default(""),

  basePrice: z.coerce
    .number()
    .min(0, "Base price cannot be negative")
    .default(0),

  sellingPrice: z.coerce
    .number()
    .min(0, "Selling price cannot be negative")
    .default(0),

  taxRate: z.coerce
    .number()
    .min(0)
    .max(100, "Tax rate cannot exceed 100")
    .default(18),

  uom: z
    .string()
    .trim()
    .max(30)
    .optional()
    .default("PCS"),

  imageUrl: z
    .string()
    .trim()
    .url("Invalid image URL")
    .nullable()
    .optional(),

  trackSerial: z
    .boolean()
    .default(false),

  status: productStatusSchema.default("active"),
});

export const updateProductSchema = createProductSchema;

export const updateProductStatusSchema = z.object({
  status: productStatusSchema,
});

export const productListQuerySchema = z.object({
  search: z.string().trim().optional().default(""),

  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(8),

  status: z
    .enum(["all", "active", "inactive", "draft"])
    .optional()
    .default("all"),

  categoryId: z
    .string()
    .uuid()
    .optional(),
});

export type CreateProductInput = z.infer<
  typeof createProductSchema
>;

export type UpdateProductInput = z.infer<
  typeof updateProductSchema
>;

export type UpdateProductStatusInput = z.infer<
  typeof updateProductStatusSchema
>;

export type ProductListQuery = z.infer<
  typeof productListQuerySchema
>;
