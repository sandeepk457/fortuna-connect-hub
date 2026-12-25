
import type { Request, Response } from "express";
import { ApiResponse } from "../../../utils/ApiResponse.js";
import { ApiError } from "../../../utils/ApiError.js";

import { websitesService } from "./websites.service.js";
import type {
  WebsitePageData,
  WebsitePageStatus,
} from "./websites.repository.js";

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

function getUserId(req: Request): string {
  const userId = req.currentUser?.id;

  if (!userId) {
    throw new ApiError(
      401,
      "Authenticated user not found",
      "USER_REQUIRED"
    );
  }

  return userId;
}

function getPageId(req: Request): string {
  const id = req.params.id;

  return Array.isArray(id) ? id[0] : id;
}

export const websitesController = {
  async getPages(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const result = await websitesService.listPages(tenantId, {
      search: String(req.query.search ?? ""),
      status: String(req.query.status ?? "all"),
      limit: Number(req.query.limit ?? 20),
      offset: Number(req.query.offset ?? 0),
    });

    return res.status(200).json(
      new ApiResponse("Website pages retrieved successfully", result)
    );
  },

  async getPageById(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const page = await websitesService.getPage(
      tenantId,
      getPageId(req)
    );

    return res.status(200).json(
      new ApiResponse("Website page retrieved successfully", page)
    );
  },

  async createPage(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const userId = getUserId(req);

    const page = await websitesService.createPage(
      tenantId,
      userId,
      req.body as WebsitePageData
    );

    return res.status(201).json(
      new ApiResponse("Website page created successfully", page)
    );
  },

  async updatePage(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const userId = getUserId(req);

    const page = await websitesService.updatePage(
      tenantId,
      userId,
      getPageId(req),
      req.body as WebsitePageData
    );

    return res.status(200).json(
      new ApiResponse("Website page updated successfully", page)
    );
  },

  async updatePageStatus(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const userId = getUserId(req);

    const status = String(req.body.status) as WebsitePageStatus;

    const page = await websitesService.updatePageStatus(
      tenantId,
      userId,
      getPageId(req),
      status
    );

    return res.status(200).json(
      new ApiResponse("Website page status updated successfully", page)
    );
  },

  async deletePage(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const result = await websitesService.deletePage(
      tenantId,
      getPageId(req)
    );

    return res.status(200).json(
      new ApiResponse("Website page deleted successfully", result)
    );
  },
};
