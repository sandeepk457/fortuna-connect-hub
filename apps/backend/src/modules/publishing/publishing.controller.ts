
import type { Request, Response } from "express";
import { publishingService } from "./publishing.service.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";

const ALLOWED_CONTENT_TYPES = [
  "products",
  "categories",
  "promotions",
  "pricing",
  "banners",
  "website_content",
] as const;

const ALLOWED_PUBLISHING_STATUSES = [
  "draft",
  "published",
  "unpublished",
] as const;

function getTenantId(req: Request): string {
  const tenantId = req.currentUser?.tenantId;

  if (!tenantId?.trim()) {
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

  if (!userId?.trim()) {
    throw new ApiError(
      401,
      "Authenticated user not found",
      "USER_REQUIRED"
    );
  }

  return userId;
}

function getRecordId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== "string" || !id.trim()) {
    throw new ApiError(
      400,
      "Publishing record ID is required",
      "PUBLISHING_ID_REQUIRED"
    );
  }

  return id.trim();
}

function getVersionId(req: Request): string {
  const versionId = req.params.versionId;

  if (typeof versionId !== "string" || !versionId.trim()) {
    throw new ApiError(
      400,
      "Publishing version ID is required",
      "PUBLISHING_VERSION_REQUIRED"
    );
  }

  return versionId.trim();
}

function getScheduleId(req: Request): string {
  const scheduleId = req.params.scheduleId;

  if (typeof scheduleId !== "string" || !scheduleId.trim()) {
    throw new ApiError(
      400,
      "Schedule ID is required",
      "SCHEDULE_ID_REQUIRED"
    );
  }

  return scheduleId.trim();
}

function getRequestBody(req: Request): Record<string, unknown> {
  if (
    !req.body ||
    typeof req.body !== "object" ||
    Array.isArray(req.body)
  ) {
    throw new ApiError(
      400,
      "A valid request body is required",
      "INVALID_REQUEST_BODY"
    );
  }

  return req.body as Record<string, unknown>;
}

function getPositiveInteger(
  value: unknown,
  defaultValue: number,
  maximum: number,
  field: string
): number {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new ApiError(
      400,
      `${field} must be a positive integer`,
      "INVALID_PAGINATION"
    );
  }

  return Math.min(parsed, maximum);
}

function getContentSnapshot(
  value: unknown
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new ApiError(
      400,
      "A valid content snapshot is required",
      "CONTENT_SNAPSHOT_REQUIRED"
    );
  }

  return value as Record<string, unknown>;
}

export const publishingController = {
  // GET /publishing
  async getPublishingList(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const page = getPositiveInteger(
      req.query.page,
      1,
      1000000,
      "Page"
    );

    const limit = getPositiveInteger(
      req.query.limit,
      10,
      100,
      "Limit"
    );

    const result = await publishingService.getPublishingList({
      tenantId,
      search:
        typeof req.query.search === "string"
          ? req.query.search.trim()
          : undefined,
      status:
        typeof req.query.status === "string"
          ? req.query.status.trim()
          : undefined,
      contentType:
        typeof req.query.contentType === "string"
          ? req.query.contentType.trim()
          : undefined,
      page,
      limit,
    });

    return res.status(200).json(
      new ApiResponse(
        "Publishing records fetched successfully",
        result.rows,
        result.pagination
      )
    );
  },

  // POST /publishing/sync
  async syncSourceModules(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const userId = getUserId(req);

    const result = await publishingService.syncSourceModules(
      tenantId,
      userId
    );

    return res.status(200).json(
      new ApiResponse(
        "Source modules synchronized successfully",
        result
      )
    );
  },

  // GET /publishing/stats
  async getPublishingStats(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const stats = await publishingService.getPublishingStats(
      tenantId
    );

    return res.status(200).json(
      new ApiResponse(
        "Publishing statistics fetched successfully",
        stats
      )
    );
  },

  // GET /publishing/schedules
  async getPublishingSchedules(req: Request, res: Response) {
    const tenantId = getTenantId(req);

    const recordId =
      typeof req.query.recordId === "string" &&
      req.query.recordId.trim()
        ? req.query.recordId.trim()
        : undefined;

    const schedules =
      await publishingService.getPublishingSchedules(
        tenantId,
        recordId
      );

    return res.status(200).json(
      new ApiResponse(
        "Publishing schedules fetched successfully",
        schedules
      )
    );
  },

  // GET /publishing/:id
  async getPublishingById(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const recordId = getRecordId(req);

    const record = await publishingService.getPublishingById(
      tenantId,
      recordId
    );

    return res.status(200).json(
      new ApiResponse(
        "Publishing record fetched successfully",
        record
      )
    );
  },

  // POST /publishing
  async createPublishing(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const userId = getUserId(req);
    const body = getRequestBody(req);

    const contentType =
      typeof body.contentType === "string"
        ? body.contentType.trim()
        : "";

    if (
      !ALLOWED_CONTENT_TYPES.includes(
        contentType as (typeof ALLOWED_CONTENT_TYPES)[number]
      )
    ) {
      throw new ApiError(
        400,
        "Invalid publishing content type",
        "INVALID_CONTENT_TYPE"
      );
    }

    const sourceId =
      typeof body.sourceId === "string"
        ? body.sourceId.trim()
        : "";

    if (!sourceId) {
      throw new ApiError(
        400,
        "Source ID is required",
        "SOURCE_ID_REQUIRED"
      );
    }

    if (
      body.title !== undefined &&
      body.title !== null &&
      typeof body.title !== "string"
    ) {
      throw new ApiError(
        400,
        "Title must be a string",
        "INVALID_TITLE"
      );
    }

    const publishing = await publishingService.createPublishing({
      tenantId,
      contentType,
      sourceId,
      title:
        typeof body.title === "string"
          ? body.title.trim()
          : undefined,
      contentSnapshot: getContentSnapshot(body.contentSnapshot),
      createdBy: userId,
    });

    return res.status(201).json(
      new ApiResponse(
        "Publishing record created successfully",
        publishing
      )
    );
  },

  // POST /publishing/:id/versions
  async createPublishingVersion(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const userId = getUserId(req);
    const recordId = getRecordId(req);
    const body = getRequestBody(req);

    const version = await publishingService.createPublishingVersion({
      tenantId,
      recordId,
      contentSnapshot: getContentSnapshot(body.contentSnapshot),
      createdBy: userId,
    });

    return res.status(201).json(
      new ApiResponse(
        "Publishing version created successfully",
        version
      )
    );
  },

  // GET /publishing/:id/versions/:versionId
  async getPublishingVersion(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const recordId = getRecordId(req);
    const versionId = getVersionId(req);

    const version = await publishingService.getPublishingVersion(
      tenantId,
      recordId,
      versionId
    );

    return res.status(200).json(
      new ApiResponse(
        "Publishing version fetched successfully",
        version
      )
    );
  },

  // PATCH /publishing/:id/status
  async updatePublishingStatus(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const userId = getUserId(req);
    const recordId = getRecordId(req);
    const body = getRequestBody(req);

    const versionId =
      typeof body.versionId === "string"
        ? body.versionId.trim()
        : "";

    if (!versionId) {
      throw new ApiError(
        400,
        "Version ID is required",
        "PUBLISHING_VERSION_REQUIRED"
      );
    }

    const status =
      typeof body.status === "string"
        ? body.status.trim()
        : "";

    if (
      !ALLOWED_PUBLISHING_STATUSES.includes(
        status as (typeof ALLOWED_PUBLISHING_STATUSES)[number]
      )
    ) {
      throw new ApiError(
        400,
        "Invalid publishing status",
        "INVALID_STATUS"
      );
    }

    const result = await publishingService.updatePublishingStatus(
      tenantId,
      recordId,
      versionId,
      status,
      userId
    );

    return res.status(200).json(
      new ApiResponse(
        "Publishing status updated successfully",
        result
      )
    );
  },

  // GET /publishing/:id/history
  async getPublishingHistory(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const recordId = getRecordId(req);

    const limit = getPositiveInteger(
      req.query.limit,
      50,
      100,
      "History limit"
    );

    const history = await publishingService.getPublishingHistory(
      tenantId,
      recordId,
      limit
    );

    return res.status(200).json(
      new ApiResponse(
        "Publishing history fetched successfully",
        history
      )
    );
  },

  // POST /publishing/:id/schedules
  async createPublishingSchedule(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const userId = getUserId(req);
    const recordId = getRecordId(req);
    const body = getRequestBody(req);

    const versionId =
      typeof body.versionId === "string"
        ? body.versionId.trim()
        : "";

    if (!versionId) {
      throw new ApiError(
        400,
        "Version ID is required",
        "PUBLISHING_VERSION_REQUIRED"
      );
    }

    const scheduledAt =
      typeof body.scheduledAt === "string"
        ? body.scheduledAt.trim()
        : "";

    if (!scheduledAt) {
      throw new ApiError(
        400,
        "Scheduled date is required",
        "SCHEDULE_DATE_REQUIRED"
      );
    }

    const schedule =
      await publishingService.createPublishingSchedule(
        tenantId,
        recordId,
        versionId,
        scheduledAt,
        userId
      );

    return res.status(201).json(
      new ApiResponse(
        "Publishing schedule created successfully",
        schedule
      )
    );
  },

  // DELETE /publishing/schedules/:scheduleId
  async cancelPublishingSchedule(req: Request, res: Response) {
    const tenantId = getTenantId(req);
    const scheduleId = getScheduleId(req);

    const result =
      await publishingService.cancelPublishingSchedule(
        tenantId,
        scheduleId
      );

    return res.status(200).json(
      new ApiResponse(
        "Publishing schedule cancelled successfully",
        result
      )
    );
  },
};
