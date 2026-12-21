
import { z } from "zod";

const uuidSchema = z.string().uuid("Invalid UUID");

const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must use YYYY-MM-DD format"
).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}, "Invalid calendar date");

const pricingStatusSchema = z.enum([
  "Draft",
  "Published",
  "Scheduled",
  "Expired",
]);

export const pricingSlabSchema = z.object({
  minQty: z.number().int().min(1),
  maxQty: z.number().int().min(1).nullable().optional(),
  price: z.number().min(0),
}).superRefine((slab, ctx) => {
  if (
    slab.maxQty !== null &&
    slab.maxQty !== undefined &&
    slab.maxQty < slab.minQty
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["maxQty"],
      message: "Maximum quantity cannot be less than minimum quantity",
    });
  }
});

export const createPricingSchema = z.object({
  productId: uuidSchema,
  mrp: z.number().min(0),
  sellingPrice: z.number().min(0),
  taxRate: z.number().min(0).max(100),
  effectiveFrom: dateSchema,
  effectiveTo: dateSchema.nullable().optional(),
  status: pricingStatusSchema.default("Draft"),
  slabs: z.array(pricingSlabSchema).max(100).default([]),
}).superRefine((data, ctx) => {
  if (
    data.effectiveTo &&
    data.effectiveTo < data.effectiveFrom
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["effectiveTo"],
      message: "Effective To cannot be before Effective From",
    });
  }

  const slabs = [...data.slabs].sort(
    (a, b) => a.minQty - b.minQty
  );

  for (let i = 1; i < slabs.length; i++) {
    const previous = slabs[i - 1];
    const current = slabs[i];

    if (
      previous.maxQty == null ||
      current.minQty <= previous.maxQty
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["slabs"],
        message: "Quantity slabs must not overlap",
      });
      break;
    }
  }
});

export const updatePricingSchema = createPricingSchema;

export const updatePricingStatusSchema = z.object({
  status: pricingStatusSchema,
});

export const pricingListQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum([
    "All",
    "Draft",
    "Published",
    "Scheduled",
    "Expired",
  ]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const pricingImportConfirmSchema = z.object({
  records: z.array(
    z.object({
      productId: uuidSchema,
      sku: z.string().trim().min(1),
      productName: z.string().trim().min(1),
      mrp: z.number().min(0),
      sellingPrice: z.number().min(0),
      taxRate: z.number().min(0).max(100),
      effectiveFrom: dateSchema,
      effectiveTo: dateSchema.nullable(),
      status: pricingStatusSchema,
      slabs: z.array(pricingSlabSchema).max(100),
      sourceRows: z.array(z.number().int().min(2)),
    })
  ).min(1).max(5000),
});

export type CreatePricingInput = z.infer<
  typeof createPricingSchema
>;

export type UpdatePricingInput = z.infer<
  typeof updatePricingSchema
>;

export type PricingSlab = z.infer<
  typeof pricingSlabSchema
>;

export type PricingImportConfirmInput = z.infer<
  typeof pricingImportConfirmSchema
>;
