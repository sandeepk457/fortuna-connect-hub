
import type { Request, Response } from "express";

import { ApiError } from "../../../utils/ApiError.js";
import { ApiResponse } from "../../../utils/ApiResponse.js";

import { bannersService } from "./banners.service.js";
import type {
  BannerPlacement,
  BannerStatus,
  CreateBannerData,
  UpdateBannerData,
} from "./banners.repository.js";

type Actor = {
  id: string;
  tenantId: string;
};

function getActor(req: Request): Actor {
  const currentUser = req.currentUser;

  if (!currentUser) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }

  return {
    id: currentUser.id,
    tenantId: currentUser.tenantId,
  };
}

function getBannerId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== "string" || !id) {
    throw new ApiError(400, "Banner ID is required", "BANNER_ID_REQUIRED");
  }

  return id;
}

export const bannersController = {
  async listBanners(req: Request, res: Response) {
    const actor = getActor(req);

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1
    ) {
      throw new ApiError(400, "Invalid pagination values", "INVALID_PAGINATION");
    }

    const placement = req.query.placement as string | undefined;
    const status = req.query.status as string | undefined;

    const result = await bannersService.listBanners(actor.tenantId, {
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      placement: placement as BannerPlacement | undefined,
      status: status as BannerStatus | undefined,
      page,
      limit: Math.min(limit, 100),
    });

    return res
      .status(200)
      .json(new ApiResponse("Banners retrieved successfully", result));
  },

  async getBanner(req: Request, res: Response) {
    const actor = getActor(req);
    const banner = await bannersService.getBanner(
      actor.tenantId,
      getBannerId(req)
    );

    return res
      .status(200)
      .json(new ApiResponse("Banner retrieved successfully", banner));
  },

  async createBanner(req: Request, res: Response) {
    const actor = getActor(req);

    const banner = await bannersService.createBanner(
      actor.tenantId,
      actor.id,
      req.body as CreateBannerData
    );

    return res
      .status(201)
      .json(new ApiResponse("Banner created successfully", banner));
  },

  async updateBanner(req: Request, res: Response) {
    const actor = getActor(req);

    const banner = await bannersService.updateBanner(
      actor.tenantId,
      actor.id,
      getBannerId(req),
      req.body as UpdateBannerData
    );

    return res
      .status(200)
      .json(new ApiResponse("Banner updated successfully", banner));
  },

  async deleteBanner(req: Request, res: Response) {
    const actor = getActor(req);

    const result = await bannersService.deleteBanner(
      actor.tenantId,
      getBannerId(req)
    );

    return res
      .status(200)
      .json(new ApiResponse("Banner deleted successfully", result));
  },
};
