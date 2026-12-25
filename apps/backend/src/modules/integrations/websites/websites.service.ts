
import { ApiError } from "../../../utils/ApiError.js";

import {
  websitesRepository,
  type WebsitePageData,
  type WebsitePageFilters,
  type WebsitePageStatus,
} from "./websites.repository.js";

const ALLOWED_STATUSES: WebsitePageStatus[] = [
  "draft",
  "scheduled",
  "published",
  "archived",
];

function validatePageData(data: WebsitePageData) {
  const title = data.title?.trim();
  const slug = data.slug?.trim().toLowerCase();

  if (!title) {
    throw new ApiError(400, "Page title is required", "PAGE_TITLE_REQUIRED");
  }

  if (title.length > 200) {
    throw new ApiError(400, "Page title cannot exceed 200 characters", "PAGE_TITLE_TOO_LONG");
  }

  if (!slug) {
    throw new ApiError(400, "Page slug is required", "PAGE_SLUG_REQUIRED");
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new ApiError(
      400,
      "Slug must contain lowercase letters, numbers and hyphens only",
      "INVALID_PAGE_SLUG"
    );
  }

  if (slug.length > 200) {
    throw new ApiError(400, "Page slug cannot exceed 200 characters", "PAGE_SLUG_TOO_LONG");
  }

  if (
    data.status &&
    !ALLOWED_STATUSES.includes(data.status)
  ) {
    throw new ApiError(400, "Invalid page status", "INVALID_PAGE_STATUS");
  }

  if (
    data.content !== undefined &&
    (typeof data.content !== "object" || data.content === null || Array.isArray(data.content))
  ) {
    throw new ApiError(
      400,
      "Page content must be a JSON object",
      "INVALID_PAGE_CONTENT"
    );
  }

  return {
    ...data,
    title,
    slug,
  };
}

async function validateFeaturedImage(
  tenantId: string,
  data: WebsitePageData
) {
  if (!data.featuredImageId) {
    return {
      ...data,
      featuredImageUrl: data.featuredImageUrl ?? null,
    };
  }

  const media = await websitesRepository.findMediaById(
    tenantId,
    data.featuredImageId
  );

  if (!media) {
    throw new ApiError(
      400,
      "Featured image does not exist or does not belong to this tenant",
      "INVALID_FEATURED_IMAGE"
    );
  }

  return {
    ...data,
    featuredImageUrl: media.secure_url,
  };
}

export const websitesService = {
  async listPages(tenantId: string, filters: WebsitePageFilters = {}) {
    return websitesRepository.findAll(tenantId, filters);
  },

  async getPage(tenantId: string, id: string) {
    const page = await websitesRepository.findById(tenantId, id);

    if (!page) {
      throw new ApiError(404, "Website page not found", "PAGE_NOT_FOUND");
    }

    return page;
  },

  async createPage(
    tenantId: string,
    userId: string | null,
    input: WebsitePageData
  ) {
    const data = validatePageData(input);
    const normalizedData = await validateFeaturedImage(tenantId, data);

    const existing = await websitesRepository.findBySlug(
      tenantId,
      normalizedData.slug
    );

    if (existing) {
      throw new ApiError(
        409,
        "A page with this slug already exists",
        "PAGE_SLUG_ALREADY_EXISTS"
      );
    }

    const id = await websitesRepository.create(
      tenantId,
      userId,
      normalizedData
    );

    if (!id) {
      throw new ApiError(500, "Failed to create website page", "PAGE_CREATE_FAILED");
    }

    return this.getPage(tenantId, id);
  },

  async updatePage(
    tenantId: string,
    userId: string | null,
    id: string,
    input: WebsitePageData
  ) {
    const existingPage = await this.getPage(tenantId, id);

    if (existingPage.status === "published") {
      throw new ApiError(
        409,
        "Published pages cannot be edited. Create a new draft version first.",
        "PUBLISHED_PAGE_LOCKED"
      );
    }

    const data = validatePageData(input);
    const normalizedData = await validateFeaturedImage(tenantId, data);

    const existingSlug = await websitesRepository.findBySlug(
      tenantId,
      normalizedData.slug
    );

    if (existingSlug && existingSlug.id !== id) {
      throw new ApiError(
        409,
        "A page with this slug already exists",
        "PAGE_SLUG_ALREADY_EXISTS"
      );
    }

    const updated = await websitesRepository.update(
      tenantId,
      userId,
      id,
      normalizedData
    );

    if (!updated) {
      throw new ApiError(
        409,
        "Page could not be updated",
        "PAGE_UPDATE_FAILED"
      );
    }

    return this.getPage(tenantId, id);
  },

  async updatePageStatus(
    tenantId: string,
    userId: string | null,
    id: string,
    status: WebsitePageStatus
  ) {
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new ApiError(400, "Invalid page status", "INVALID_PAGE_STATUS");
    }

    await this.getPage(tenantId, id);

    const updated = await websitesRepository.updateStatus(
      tenantId,
      id,
      status,
      userId
    );

    if (!updated) {
      throw new ApiError(404, "Website page not found", "PAGE_NOT_FOUND");
    }

    return this.getPage(tenantId, id);
  },

  async deletePage(tenantId: string, id: string) {
    const page = await this.getPage(tenantId, id);

    if (page.status !== "draft" && page.status !== "archived") {
      throw new ApiError(
        409,
        "Only draft or archived pages can be deleted",
        "PAGE_DELETE_NOT_ALLOWED"
      );
    }

    const deleted = await websitesRepository.delete(tenantId, id);

    if (!deleted) {
      throw new ApiError(404, "Website page not found", "PAGE_NOT_FOUND");
    }

    return { id };
  },
};
