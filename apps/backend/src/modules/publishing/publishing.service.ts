
import type { PoolClient } from "pg";
import { publishingRepository } from "./publishing.repository.js";
import { ApiError } from "../../utils/ApiError.js";

type PublishingStatus = "draft" | "published" | "unpublished";

const ALLOWED_STATUSES: PublishingStatus[] = [
  "draft",
  "published",
  "unpublished",
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const validateUuid = (value: string, field: string) => {
  if (!value || !UUID_REGEX.test(value)) {
    throw new ApiError(400, `Invalid ${field}`, "INVALID_UUID");
  }
};

const validateRequired = (value: unknown, field: string) => {
  if (value === undefined || value === null || value === "") {
    throw new ApiError(400, `${field} is required`, "VALIDATION_ERROR");
  }
};

const validateContentSnapshot = (
  value: Record<string, unknown>,
  field = "Content snapshot"
) => {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new ApiError(
      400,
      `${field} must be a valid object`,
      "VALIDATION_ERROR"
    );
  }
};

const withTransaction = async <T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> => {
  const client = await publishingRepository.getClient();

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
};

export const publishingService = {
  async getPublishingList(input: {
    tenantId: string;
    search?: string;
    status?: string;
    contentType?: string;
    page?: number;
    limit?: number;
  }) {
    validateUuid(input.tenantId, "tenant ID");

    const page = Math.max(1, Number(input.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(input.limit) || 10));
    const offset = (page - 1) * limit;

    const result = await publishingRepository.getPublishingList({
      tenantId: input.tenantId,
      search: input.search,
      status: input.status,
      contentType: input.contentType,
      limit,
      offset,
    });

    return {
      ...result,
      pagination: {
        page,
        limit,
        total: Number(result.total || 0),
        totalPages: Math.ceil(Number(result.total || 0) / limit),
      },
    };
  },

  async getPublishingById(tenantId: string, recordId: string) {
    validateUuid(tenantId, "tenant ID");
    validateUuid(recordId, "publishing record ID");

    const record = await publishingRepository.getPublishingById(
      tenantId,
      recordId
    );

    if (!record) {
      throw new ApiError(404, "Publishing record not found", "NOT_FOUND");
    }

    return record;
  },

  async createPublishing(input: {
    tenantId: string;
    contentType: string;
    sourceId: string;
    title?: string;
    contentSnapshot: Record<string, unknown>;
    createdBy?: string;
  }) {
    validateUuid(input.tenantId, "tenant ID");
    validateUuid(input.sourceId, "source ID");
    validateRequired(input.contentType, "Content type");
    validateContentSnapshot(input.contentSnapshot);

    return withTransaction(async (client) => {
      return publishingRepository.createPublishingRecord(client, input);
    });
  },

  async createPublishingVersion(input: {
    tenantId: string;
    recordId: string;
    contentSnapshot: Record<string, unknown>;
    createdBy?: string;
  }) {
    validateUuid(input.tenantId, "tenant ID");
    validateUuid(input.recordId, "publishing record ID");
    validateContentSnapshot(input.contentSnapshot);

    return withTransaction(async (client) => {
      const version = await publishingRepository.createPublishingVersion(
        client,
        {
          tenantId: input.tenantId,
          publishingRecordId: input.recordId,
          contentSnapshot: input.contentSnapshot,
          createdBy: input.createdBy,
        }
      );

      if (!version) {
        throw new ApiError(404, "Publishing record not found", "NOT_FOUND");
      }

      return version;
    });
  },

  async getPublishingVersion(
    tenantId: string,
    recordId: string,
    versionId: string
  ) {
    validateUuid(tenantId, "tenant ID");
    validateUuid(recordId, "publishing record ID");
    validateUuid(versionId, "version ID");

    const version = await publishingRepository.getPublishingVersion(
      tenantId,
      recordId,
      versionId
    );

    if (!version) {
      throw new ApiError(404, "Publishing version not found", "NOT_FOUND");
    }

    return version;
  },

  async updatePublishingStatus(
    tenantId: string,
    recordId: string,
    versionId: string,
    status: string,
    performedBy?: string
  ) {
    validateUuid(tenantId, "tenant ID");
    validateUuid(recordId, "publishing record ID");
    validateUuid(versionId, "version ID");

    if (!ALLOWED_STATUSES.includes(status as PublishingStatus)) {
      throw new ApiError(400, "Invalid publishing status", "INVALID_STATUS");
    }

    return withTransaction(async (client) => {
      const result = await publishingRepository.updatePublishingStatus(
        client,
        tenantId,
        recordId,
        versionId,
        status,
        performedBy
      );

      if (!result) {
        throw new ApiError(
          404,
          "Publishing record or version not found",
          "NOT_FOUND"
        );
      }

      return result;
    });
  },

  async createPublishingSchedule(
    tenantId: string,
    recordId: string,
    versionId: string,
    scheduledAt: string,
    createdBy?: string
  ) {
    validateUuid(tenantId, "tenant ID");
    validateUuid(recordId, "publishing record ID");
    validateUuid(versionId, "version ID");
    validateRequired(scheduledAt, "Scheduled date");

    const scheduleDate = new Date(scheduledAt);

    if (Number.isNaN(scheduleDate.getTime())) {
      throw new ApiError(400, "Invalid scheduled date", "INVALID_DATE");
    }

    if (scheduleDate.getTime() <= Date.now()) {
      throw new ApiError(
        400,
        "Scheduled date must be in the future",
        "INVALID_DATE"
      );
    }

    return withTransaction(async (client) => {
      const schedule = await publishingRepository.createPublishingSchedule(
        client,
        tenantId,
        recordId,
        versionId,
        scheduleDate.toISOString(),
        createdBy
      );

      if (!schedule) {
        throw new ApiError(
          404,
          "Publishing record or version not found",
          "NOT_FOUND"
        );
      }

      return schedule;
    });
  },

  async getPublishingSchedules(tenantId: string, recordId?: string) {
    validateUuid(tenantId, "tenant ID");

    if (recordId) {
      validateUuid(recordId, "publishing record ID");
    }

    return publishingRepository.getPublishingSchedules(tenantId, recordId);
  },

  async cancelPublishingSchedule(tenantId: string, scheduleId: string) {
    validateUuid(tenantId, "tenant ID");
    validateUuid(scheduleId, "schedule ID");

    return withTransaction(async (client) => {
      const schedule = await publishingRepository.cancelPublishingSchedule(
        client,
        tenantId,
        scheduleId
      );

      if (!schedule) {
        throw new ApiError(
          404,
          "Scheduled publishing record not found or already processed",
          "NOT_FOUND"
        );
      }

      return schedule;
    });
  },

  async getPublishingHistory(
    tenantId: string,
    recordId: string,
    limit = 50
  ) {
    validateUuid(tenantId, "tenant ID");
    validateUuid(recordId, "publishing record ID");

    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));

    return publishingRepository.getPublishingHistory(
      tenantId,
      recordId,
      safeLimit
    );
  },

  async syncSourceModules(tenantId: string, performedBy?: string) {
    validateUuid(tenantId, "tenant ID");

    if (performedBy) {
      validateUuid(performedBy, "performed by user ID");
    }

    return withTransaction(async (client) => {
      const result = await publishingRepository.syncSourceModules(
        client,
        tenantId,
        performedBy
      );

      return {
        success: true,
        message: "Source modules synchronized successfully",
        summary: result,
      };
    });
  },

  async getPublishingStats(tenantId: string) {
    validateUuid(tenantId, "tenant ID");

    return publishingRepository.getPublishingStats(tenantId);
  },
};

export default publishingService;
