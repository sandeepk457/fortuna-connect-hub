
import { pool } from "../../../config/database.js";
import { ApiError } from "../../../utils/ApiError.js";

import {
  bannersRepository,
  type BannerFilters,
  type BannerPlacement,
  type BannerStatus,
  type CreateBannerData,
  type UpdateBannerData,
} from "./banners.repository.js";

const ALLOWED_PLACEMENTS: BannerPlacement[] = [
  "home_hero",
  "home_carousel",
  "promotional_strip",
];

const ALLOWED_STATUSES: BannerStatus[] = [
  "draft",
  "scheduled",
  "published",
  "unpublished",
  "archived",
];

function validateBannerData(data: CreateBannerData | UpdateBannerData) {
  if (data.title !== undefined) {
    if (typeof data.title !== "string" || !data.title.trim()) {
      throw new ApiError(400, "Banner title is required", "INVALID_BANNER_TITLE");
    }

    if (data.title.trim().length > 255) {
      throw new ApiError(400, "Banner title is too long", "INVALID_BANNER_TITLE");
    }
  }

  if (
    data.placement !== undefined &&
    !ALLOWED_PLACEMENTS.includes(data.placement)
  ) {
    throw new ApiError(400, "Invalid banner placement", "INVALID_BANNER_PLACEMENT");
  }

  if (data.sortOrder !== undefined) {
    if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0) {
      throw new ApiError(400, "Sort order must be a non-negative integer", "INVALID_SORT_ORDER");
    }
  }

  for (const field of ["startAt", "endAt"] as const) {
    const value = data[field];

    if (value !== undefined && value !== null) {
      if (Number.isNaN(Date.parse(value))) {
        throw new ApiError(400, `Invalid ${field} date`, "INVALID_BANNER_DATE");
      }
    }
  }

  if (data.startAt && data.endAt) {
    if (new Date(data.endAt).getTime() <= new Date(data.startAt).getTime()) {
      throw new ApiError(400, "End date must be after start date", "INVALID_BANNER_DATE_RANGE");
    }
  }
}

async function validateMediaOwnership(
  tenantId: string,
  mediaIds: (string | null | undefined)[]
) {
  const ids = [...new Set(mediaIds.filter((id): id is string => Boolean(id)))];

  if (!ids.length) return;

  const result = await pool.query(
    `SELECT id
     FROM media_assets
     WHERE tenant_id = $1
       AND id = ANY($2::uuid[])`,
    [tenantId, ids]
  );

  if (result.rows.length !== ids.length) {
    throw new ApiError(
      400,
      "One or more selected media assets are invalid or do not belong to this tenant",
      "INVALID_BANNER_MEDIA"
    );
  }
}

export const bannersService = {
  async listBanners(tenantId: string, filters: BannerFilters) {
    return bannersRepository.list(tenantId, filters);
  },

  async getBanner(tenantId: string, id: string) {
    const banner = await bannersRepository.findById(tenantId, id);

    if (!banner) {
      throw new ApiError(404, "Banner not found", "BANNER_NOT_FOUND");
    }

    return banner;
  },

  async createBanner(
    tenantId: string,
    userId: string,
    data: CreateBannerData
  ) {
    validateBannerData(data);

    if (!data.title?.trim()) {
      throw new ApiError(400, "Banner title is required", "INVALID_BANNER_TITLE");
    }

    if (!data.placement) {
      throw new ApiError(400, "Banner placement is required", "INVALID_BANNER_PLACEMENT");
    }

    await validateMediaOwnership(tenantId, [
      data.desktopMediaId,
      data.mobileMediaId,
    ]);

    return bannersRepository.create(tenantId, userId, {
      ...data,
      title: data.title.trim(),
    });
  },

  async updateBanner(
    tenantId: string,
    userId: string,
    id: string,
    data: UpdateBannerData
  ) {
    const existing = await this.getBanner(tenantId, id);

    if (existing.status === "published") {
      throw new ApiError(
        409,
        "Unpublish the banner before editing it",
        "PUBLISHED_BANNER_LOCKED"
      );
    }

    validateBannerData(data);

    await validateMediaOwnership(tenantId, [
      data.desktopMediaId,
      data.mobileMediaId,
    ]);

    const updated = await bannersRepository.update(tenantId, userId, id, data);

    if (!updated) {
      throw new ApiError(404, "Banner not found", "BANNER_NOT_FOUND");
    }

    return updated;
  },

  async deleteBanner(tenantId: string, id: string) {
    await this.getBanner(tenantId, id);

    const deleted = await bannersRepository.delete(tenantId, id);

    if (!deleted) {
      throw new ApiError(
        409,
        "Published banners cannot be deleted. Unpublish or archive them first.",
        "BANNER_DELETE_NOT_ALLOWED"
      );
    }

    return { id, deleted: true };
  },

  async updateBannerStatus(
    tenantId: string,
    id: string,
    status: BannerStatus
  ) {
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new ApiError(400, "Invalid banner status", "INVALID_BANNER_STATUS");
    }

    throw new ApiError(
      501,
      "Banner status workflow will be enabled in the publishing integration step",
      "BANNER_STATUS_WORKFLOW_PENDING"
    );
  },
};
