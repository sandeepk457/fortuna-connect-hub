
import type { Request, Response } from "express";
import { tenantsService } from "./tenants.service.js";
import {
  createTenantSchema,
  updateTenantSchema,
  updateTenantStatusSchema,
  tenantIdSchema,
  tenantListQuerySchema,
} from "./tenants.validator.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

type TenantActor = {
  id: string;
  tenantId: string;
  role: string;
};

function getActor(req: Request): TenantActor {
  const currentUser = (
    req as Request & { currentUser?: TenantActor }
  ).currentUser;

  if (!currentUser) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }

  return currentUser;
}

function getId(value: string | string[]) {
  if (typeof value !== "string") {
    throw new ApiError(400, "Invalid tenant ID", "INVALID_TENANT_ID");
  }

  const parsed = tenantIdSchema.safeParse(value);

  if (!parsed.success) {
    throw new ApiError(400, "Invalid tenant ID", "INVALID_TENANT_ID");
  }

  return parsed.data;
}

export const tenantsController = {
  // GET: Retrieve tenants with search, status and pagination
  async list(req: Request, res: Response) {
    getActor(req);

    const parsed = tenantListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid tenant list parameters",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const { page, limit, search, status } = parsed.data;

    const result = await tenantsService.getTenants(
      search,
      page,
      limit,
      status
    );

    res.status(200).json(
      new ApiResponse(
        "Tenants retrieved successfully",
        result.tenants,
        result.pagination
      )
    );
  },

  // GET: Retrieve tenant by ID
  async getById(req: Request, res: Response) {
    getActor(req);

    const tenant = await tenantsService.getTenant(
      getId(req.params.id)
    );

    res.status(200).json(
      new ApiResponse("Tenant retrieved successfully", tenant)
    );
  },

  // POST: Create tenant
  async create(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = createTenantSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid tenant details",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const tenant = await tenantsService.createTenant(
      parsed.data,
      actor
    );

    res.status(201).json(
      new ApiResponse("Tenant created successfully", tenant)
    );
  },

  // PUT: Update tenant
  async update(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = updateTenantSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid tenant details",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const tenant = await tenantsService.updateTenant(
      getId(req.params.id),
      parsed.data,
      actor
    );

    res.status(200).json(
      new ApiResponse("Tenant updated successfully", tenant)
    );
  },

  // PATCH: Activate, deactivate or suspend tenant
  async updateStatus(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = updateTenantStatusSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid tenant status",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const tenant = await tenantsService.updateStatus(
      getId(req.params.id),
      parsed.data.status,
      actor
    );

    res.status(200).json(
      new ApiResponse("Tenant status updated successfully", tenant)
    );
  },
};
