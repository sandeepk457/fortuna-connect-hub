
import type { Request, Response } from "express";
import { promotionsService } from "./promotions.service.js";
import { ApiResponse } from "../../../utils/ApiResponse.js";
import { ApiError } from "../../../utils/ApiError.js";

function getTenantId(req: Request): string {
  const tenantId = req.currentUser?.tenantId;

  if (!tenantId) {
    throw new ApiError(
      401,
      "Authenticated tenant not found",
      "TENANT_REQUIRED"
    );
  }

  return tenantId;
}


function getPromotionId(req: Request): string {
  const promotionId = req.params.id;

  if (typeof promotionId !== "string" || !promotionId.trim()) {
    throw new ApiError(
      400,
      "Promotion ID is required",
      "PROMOTION_ID_REQUIRED"
    );
  }

  return promotionId;
}


export const promotionsController = {
  // GET /promotions
  async getPromotions(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const result = await promotionsService.getPromotions({
      tenantId,
      search:
        typeof req.query.search === "string"
          ? req.query.search
          : undefined,
      status:
        typeof req.query.status === "string"
          ? req.query.status
          : undefined,
      promotionType:
        typeof req.query.promotionType === "string"
          ? req.query.promotionType
          : undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
    });

    return res.status(200).json(
      new ApiResponse(
        "Promotions fetched successfully",
        result.promotions,
        result.pagination
      )
    );
  },

  // GET /promotions/stats
  async getPromotionStats(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const stats = await promotionsService.getPromotionStats(
      tenantId
    );

    return res.status(200).json(
      new ApiResponse(
        "Promotion statistics fetched successfully",
        stats
      )
    );
  },

  // GET /promotions/products
  async getProducts(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : undefined;

    const limit = Number(req.query.limit) || 100;

    const products = await promotionsService.getProducts(
      tenantId,
      search,
      limit
    );

    return res.status(200).json(
      new ApiResponse(
        "Products fetched successfully",
        products
      )
    );
  },

  // GET /promotions/:id
  async getPromotionById(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const promotionId = getPromotionId(req);

    const promotion = await promotionsService.getPromotionById(
      tenantId,
      promotionId
    );

    return res.status(200).json(
      new ApiResponse(
        "Promotion fetched successfully",
        promotion
      )
    );
  },

  // POST /promotions
  async createPromotion(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const promotion = await promotionsService.createPromotion(
      tenantId,
      req.body
    );

    return res.status(201).json(
      new ApiResponse(
        "Promotion created successfully",
        promotion
      )
    );
  },

  // PUT /promotions/:id
  async updatePromotion(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const promotionId = getPromotionId(req);

    const promotion = await promotionsService.updatePromotion(
      tenantId,
      promotionId,
      req.body
    );

    return res.status(200).json(
      new ApiResponse(
        "Promotion updated successfully",
        promotion
      )
    );
  },

  // PATCH /promotions/:id/status
  async updatePromotionStatus(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const promotionId = getPromotionId(req);

    const status = req.body?.status;

    if (typeof status !== "string" || !status.trim()) {
      throw new ApiError(
        400,
        "Promotion status is required",
        "PROMOTION_STATUS_REQUIRED"
      );
    }

    const promotion =
      await promotionsService.updatePromotionStatus(
        tenantId,
        promotionId,
        status
      );

    return res.status(200).json(
      new ApiResponse(
        "Promotion status updated successfully",
        promotion
      )
    );
  },

  // DELETE /promotions/:id
  async deletePromotion(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const promotionId = getPromotionId(req);

    const result = await promotionsService.deletePromotion(
      tenantId,
      promotionId
    );

    return res.status(200).json(
      new ApiResponse(
        "Promotion deleted successfully",
        result
      )
    );
  },
};
