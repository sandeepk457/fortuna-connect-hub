
import type { PoolClient } from "pg";
import {
  promotionsRepository,
  type PromotionInput,
  type PromotionListFilters,
} from "./promotions.repository.js";
import { ApiError } from "../../../utils/ApiError.js";

const PROMOTION_TYPES = [
  "PERCENTAGE",
  "FIXED",
  "BUY_X_GET_Y",
  "COMBO",
];

const PROMOTION_STATUSES = [
  "Draft",
  "Scheduled",
  "Active",
  "Expired",
  "Paused",
];

interface PromotionListParams {
  tenantId: string;
  search?: string;
  status?: string;
  promotionType?: string;
  page?: number;
  limit?: number;
}

interface PromotionPayload {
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

function validateUuid(value: string, field = "ID") {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(value)) {
    throw new ApiError(400, `Invalid ${field}`, "INVALID_UUID");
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

function validateNonNegativeNumber(
  value: number | null | undefined,
  field: string
) {
  if (
    value !== undefined &&
    value !== null &&
    (!Number.isFinite(value) || value < 0)
  ) {
    throw new ApiError(
      400,
      `${field} must be zero or greater`,
      "INVALID_PROMOTION_INPUT"
    );
  }
}

function normalizePayload(
  tenantId: string,
  payload: PromotionPayload
): PromotionInput {
  if (!payload.name?.trim()) {
    throw new ApiError(
      400,
      "Promotion name is required",
      "PROMOTION_NAME_REQUIRED"
    );
  }

  if (!PROMOTION_TYPES.includes(payload.promotionType)) {
    throw new ApiError(
      400,
      "Invalid promotion type",
      "INVALID_PROMOTION_TYPE"
    );
  }

  const status = payload.status ?? "Draft";

  if (!PROMOTION_STATUSES.includes(status)) {
    throw new ApiError(
      400,
      "Invalid promotion status",
      "INVALID_PROMOTION_STATUS"
    );
  }

  const startDate = new Date(payload.startDate);
  const endDate = new Date(payload.endDate);

  if (
    !payload.startDate ||
    !payload.endDate ||
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime())
  ) {
    throw new ApiError(
      400,
      "Valid promotion start and end dates are required",
      "INVALID_PROMOTION_DATES"
    );
  }

  if (endDate <= startDate) {
    throw new ApiError(
      400,
      "Promotion end date must be after start date",
      "INVALID_PROMOTION_DATES"
    );
  }

  validateNonNegativeNumber(payload.discountValue, "Discount value");
  validateNonNegativeNumber(payload.maxDiscount, "Maximum discount");
  validateNonNegativeNumber(
    payload.minOrderValue ?? 0,
    "Minimum order value"
  );

  validatePositiveInteger(payload.buyQuantity, "Buy quantity");
  validatePositiveInteger(payload.getQuantity, "Get quantity");
  validatePositiveInteger(payload.usageLimit, "Usage limit");
  validatePositiveInteger(
    payload.perCustomerLimit,
    "Per customer limit"
  );

  if (
    payload.promotionType === "PERCENTAGE" &&
    (payload.discountValue == null || payload.discountValue > 100)
  ) {
    throw new ApiError(
      400,
      "Percentage discount must be between 0 and 100",
      "INVALID_DISCOUNT_VALUE"
    );
  }

  if (
    payload.promotionType === "FIXED" &&
    payload.discountValue == null
  ) {
    throw new ApiError(
      400,
      "Fixed discount value is required",
      "DISCOUNT_VALUE_REQUIRED"
    );
  }

  if (
    payload.promotionType === "BUY_X_GET_Y" &&
    (payload.buyQuantity == null || payload.getQuantity == null)
  ) {
    throw new ApiError(
      400,
      "Buy quantity and get quantity are required",
      "QUANTITY_REQUIRED"
    );
  }

  const productIds = [...new Set(payload.productIds ?? [])];

  for (const productId of productIds) {
    validateUuid(productId, "Product ID");
  }

  return {
    tenantId,
    name: payload.name.trim(),
    description: payload.description?.trim() || null,
    promotionType: payload.promotionType,
    discountValue: payload.discountValue ?? null,
    maxDiscount: payload.maxDiscount ?? null,
    minOrderValue: payload.minOrderValue ?? 0,
    buyQuantity: payload.buyQuantity ?? null,
    getQuantity: payload.getQuantity ?? null,
    usageLimit: payload.usageLimit ?? null,
    perCustomerLimit: payload.perCustomerLimit ?? null,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    status,
    priority: payload.priority ?? 0,
    isStackable: payload.isStackable ?? false,
    productIds,
  };
}

async function verifyProducts(
  client: PoolClient,
  tenantId: string,
  productIds: string[]
) {
  if (!productIds.length) return;

  const products = await promotionsRepository.getProductsByIds(
    client,
    tenantId,
    productIds
  );

  if (products.length !== productIds.length) {
    throw new ApiError(
      400,
      "One or more selected products are invalid or belong to another tenant",
      "INVALID_PROMOTION_PRODUCTS"
    );
  }
}

async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await promotionsRepository.getClient();

  try {
    await client.query("BEGIN");

    const result = await callback(client);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export const promotionsService = {
  async getPromotions(params: PromotionListParams) {
    const page = Math.max(1, Math.floor(params.page ?? 1));
    const limit = Math.min(
      100,
      Math.max(1, Math.floor(params.limit ?? 10))
    );

    const filters: PromotionListFilters = {
      tenantId: params.tenantId,
      search: params.search,
      status: params.status,
      promotionType: params.promotionType,
      limit,
      offset: (page - 1) * limit,
    };

    const result = await promotionsRepository.getPromotionList(filters);

    return {
      promotions: result.rows,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
  },

  async getPromotionById(
    tenantId: string,
    promotionId: string
  ) {
    validateUuid(promotionId, "Promotion ID");

    const promotion = await promotionsRepository.getPromotionById(
      tenantId,
      promotionId
    );

    if (!promotion) {
      throw new ApiError(
        404,
        "Promotion not found",
        "PROMOTION_NOT_FOUND"
      );
    }

    return promotion;
  },

  async createPromotion(
    tenantId: string,
    payload: PromotionPayload
  ) {
    const input = normalizePayload(tenantId, payload);

    return withTransaction(async (client) => {
      await verifyProducts(client, tenantId, input.productIds);

      const promotion = await promotionsRepository.createPromotion(
        client,
        input
      );

      await promotionsRepository.replacePromotionProducts(
        client,
        tenantId,
        promotion.id,
        input.productIds
      );

      return promotionsRepository.getPromotionById(
        tenantId,
        promotion.id
      );
    });
  },

  async updatePromotion(
    tenantId: string,
    promotionId: string,
    payload: PromotionPayload
  ) {
    validateUuid(promotionId, "Promotion ID");

    const input = normalizePayload(tenantId, payload);

    return withTransaction(async (client) => {
      const existing = await promotionsRepository.findPromotionForUpdate(
        client,
        promotionId,
        tenantId
      );

      if (!existing) {
        throw new ApiError(
          404,
          "Promotion not found",
          "PROMOTION_NOT_FOUND"
        );
      }

      await verifyProducts(client, tenantId, input.productIds);

      const updated = await promotionsRepository.updatePromotion(
        client,
        promotionId,
        tenantId,
        input
      );

      if (!updated) {
        throw new ApiError(
          404,
          "Promotion not found",
          "PROMOTION_NOT_FOUND"
        );
      }

      await promotionsRepository.replacePromotionProducts(
        client,
        tenantId,
        promotionId,
        input.productIds
      );

      return promotionsRepository.getPromotionById(
        tenantId,
        promotionId
      );
    });
  },

  async updatePromotionStatus(
    tenantId: string,
    promotionId: string,
    status: string
  ) {
    validateUuid(promotionId, "Promotion ID");

    if (!PROMOTION_STATUSES.includes(status)) {
      throw new ApiError(
        400,
        "Invalid promotion status",
        "INVALID_PROMOTION_STATUS"
      );
    }

    const promotion = await promotionsRepository.updatePromotionStatus(
      tenantId,
      promotionId,
      status
    );

    if (!promotion) {
      throw new ApiError(
        404,
        "Promotion not found",
        "PROMOTION_NOT_FOUND"
      );
    }

    return promotion;
  },

  async deletePromotion(
    tenantId: string,
    promotionId: string
  ) {
    validateUuid(promotionId, "Promotion ID");

    const usageCount =
      await promotionsRepository.getPromotionUsageCount(
        tenantId,
        promotionId
      );

    if (usageCount > 0) {
      throw new ApiError(
        409,
        "This promotion has usage history and cannot be deleted",
        "PROMOTION_HAS_USAGE"
      );
    }

    const deleted = await promotionsRepository.deletePromotion(
      tenantId,
      promotionId
    );

    if (!deleted) {
      throw new ApiError(
        404,
        "Promotion not found",
        "PROMOTION_NOT_FOUND"
      );
    }

    return {
      id: deleted.id,
      deleted: true,
    };
  },

  async getPromotionStats(tenantId: string) {
    return promotionsRepository.getPromotionStats(tenantId);
  },

  async getProducts(
    tenantId: string,
    search?: string,
    limit = 100
  ) {
    return promotionsRepository.getProducts(
      tenantId,
      search,
      limit
    );
  },
};
