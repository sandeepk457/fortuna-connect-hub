
import { ApiError } from "../../../utils/ApiError.js";

const PROMOTION_TYPES = [
  "PERCENTAGE",
  "FIXED",
  "BUY_X_GET_Y",
  "COMBO",
] as const;

const PROMOTION_STATUSES = [
  "Draft",
  "Scheduled",
  "Active",
  "Paused",
  "Expired",
] as const;

export interface PromotionValidationInput {
  name: string;
  description?: string | null;
  promotionType: string;
  discountValue?: number | null;
  maxDiscount?: number | null;
  minOrderValue?: number;
  buyQuantity?: number | null;
  getQuantity?: number | null;
  usageLimit?: number | null;
  perCustomerLimit?: number | null;
  startDate: string;
  endDate: string;
  status?: string;
  priority?: number;
  isStackable?: boolean;
  productIds?: string[];
}

function isOptionalNumber(value: unknown): boolean {
  return value === undefined || value === null ||
    (typeof value === "number" && Number.isFinite(value));
}

function validateNonNegative(
  value: number | null | undefined,
  field: string
) {
  if (value !== undefined && value !== null && value < 0) {
    throw new ApiError(
      400,
      `${field} cannot be negative`,
      "INVALID_PROMOTION_INPUT"
    );
  }
}

function validatePositiveInteger(
  value: number | null | undefined,
  field: string
) {
  if (
    value !== undefined &&
    value !== null &&
    (!Number.isInteger(value) || value <= 0)
  ) {
    throw new ApiError(
      400,
      `${field} must be a positive integer`,
      "INVALID_PROMOTION_INPUT"
    );
  }
}

export const promotionsValidator = {
  validateCreateOrUpdate(payload: unknown): PromotionValidationInput {
    if (
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    ) {
      throw new ApiError(
        400,
        "Invalid promotion request body",
        "INVALID_PROMOTION_INPUT"
      );
    }

    const data = payload as Record<string, unknown>;

    if (
      typeof data.name !== "string" ||
      !data.name.trim()
    ) {
      throw new ApiError(
        400,
        "Promotion name is required",
        "PROMOTION_NAME_REQUIRED"
      );
    }

    if (
      typeof data.promotionType !== "string" ||
      !PROMOTION_TYPES.includes(
        data.promotionType as (typeof PROMOTION_TYPES)[number]
      )
    ) {
      throw new ApiError(
        400,
        "Invalid promotion type",
        "INVALID_PROMOTION_TYPE"
      );
    }

    const status = data.status ?? "Draft";

    if (
      typeof status !== "string" ||
      !PROMOTION_STATUSES.includes(
        status as (typeof PROMOTION_STATUSES)[number]
      )
    ) {
      throw new ApiError(
        400,
        "Invalid promotion status",
        "INVALID_PROMOTION_STATUS"
      );
    }

    const numericFields = [
      ["discountValue", data.discountValue],
      ["maxDiscount", data.maxDiscount],
      ["minOrderValue", data.minOrderValue],
      ["buyQuantity", data.buyQuantity],
      ["getQuantity", data.getQuantity],
      ["usageLimit", data.usageLimit],
      ["perCustomerLimit", data.perCustomerLimit],
      ["priority", data.priority],
    ] as const;

    for (const [field, value] of numericFields) {
      if (!isOptionalNumber(value)) {
        throw new ApiError(
          400,
          `${field} must be a valid number`,
          "INVALID_PROMOTION_INPUT"
        );
      }
    }

    validateNonNegative(data.discountValue as number | null | undefined, "Discount value");
    validateNonNegative(data.maxDiscount as number | null | undefined, "Maximum discount");
    validateNonNegative(data.minOrderValue as number | undefined, "Minimum order value");
    validateNonNegative(data.priority as number | undefined, "Priority");

    validatePositiveInteger(data.buyQuantity as number | null | undefined, "Buy quantity");
    validatePositiveInteger(data.getQuantity as number | null | undefined, "Get quantity");
    validatePositiveInteger(data.usageLimit as number | null | undefined, "Usage limit");
    validatePositiveInteger(data.perCustomerLimit as number | null | undefined, "Per customer limit");

    if (
      data.promotionType === "PERCENTAGE" &&
      (data.discountValue == null ||
        typeof data.discountValue !== "number" ||
        data.discountValue > 100 ||
        data.discountValue < 0)
    ) {
      throw new ApiError(
        400,
        "Percentage discount must be between 0 and 100",
        "INVALID_DISCOUNT_VALUE"
      );
    }

    if (
      data.promotionType === "FIXED" &&
      data.discountValue == null
    ) {
      throw new ApiError(
        400,
        "Fixed discount value is required",
        "DISCOUNT_VALUE_REQUIRED"
      );
    }

    if (
      data.promotionType === "BUY_X_GET_Y" &&
      (data.buyQuantity == null || data.getQuantity == null)
    ) {
      throw new ApiError(
        400,
        "Buy quantity and get quantity are required",
        "QUANTITY_REQUIRED"
      );
    }

    if (
      typeof data.startDate !== "string" ||
      typeof data.endDate !== "string"
    ) {
      throw new ApiError(
        400,
        "Promotion start and end dates are required",
        "INVALID_PROMOTION_DATES"
      );
    }

    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      throw new ApiError(
        400,
        "Promotion end date must be after start date",
        "INVALID_PROMOTION_DATES"
      );
    }

    if (
      data.description !== undefined &&
      data.description !== null &&
      typeof data.description !== "string"
    ) {
      throw new ApiError(
        400,
        "Description must be text",
        "INVALID_PROMOTION_INPUT"
      );
    }

    if (
      data.isStackable !== undefined &&
      typeof data.isStackable !== "boolean"
    ) {
      throw new ApiError(
        400,
        "isStackable must be true or false",
        "INVALID_PROMOTION_INPUT"
      );
    }

    if (
      data.productIds !== undefined &&
      (!Array.isArray(data.productIds) ||
        !data.productIds.every((id) => typeof id === "string"))
    ) {
      throw new ApiError(
        400,
        "Product IDs must be an array of strings",
        "INVALID_PROMOTION_PRODUCTS"
      );
    }

    return data as unknown as PromotionValidationInput;
  },

  validateStatus(status: unknown): string {
    if (
      typeof status !== "string" ||
      !PROMOTION_STATUSES.includes(
        status as (typeof PROMOTION_STATUSES)[number]
      )
    ) {
      throw new ApiError(
        400,
        "Invalid promotion status",
        "INVALID_PROMOTION_STATUS"
      );
    }

    return status;
  },
};
