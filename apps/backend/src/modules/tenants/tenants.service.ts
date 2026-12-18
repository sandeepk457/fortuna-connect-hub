
import { tenantsRepository } from "./tenants.repository.js";
import type {
  CreateTenantInput,
  UpdateTenantInput,
} from "./tenants.validator.js";
import { ApiError } from "../../utils/ApiError.js";

type TenantActor = {
  id: string;
  tenantId: string;
  role: string;
};

export const tenantsService = {
  // Retrieve tenants with search, filters and pagination
  async getTenants(
    search = "",
    page = 1,
    limit = 20,
    status: "all" | "active" | "inactive" | "suspended" = "all"
  ) {
    const safePage = Math.max(1, Math.floor(page || 1));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit || 20)));
    const safeSearch = search.trim();

    const result = await tenantsRepository.findAll(
      safeSearch,
      safeLimit,
      (safePage - 1) * safeLimit,
      status
    );

    return {
      tenants: result.tenants,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: result.total,
        totalPages: Math.ceil(result.total / safeLimit),
      },
    };
  },

  // Retrieve tenant by ID
  async getTenant(id: string) {
    const tenant = await tenantsRepository.findById(id);

    if (!tenant) {
      throw new ApiError(404, "Tenant not found", "TENANT_NOT_FOUND");
    }

    return tenant;
  },

  // Create new tenant
  async createTenant(data: CreateTenantInput, _actor: TenantActor) {
    const name = data.name.trim();
    const slug = data.slug.toLowerCase().trim();

    const existing = await tenantsRepository.findBySlug(slug);

    if (existing) {
      throw new ApiError(409, "Tenant slug already exists", "TENANT_SLUG_EXISTS");
    }

    const tenantId = await tenantsRepository.create({
      name,
      slug,
    });

    return this.getTenant(tenantId);
  },

  // Update existing tenant
  async updateTenant(
    id: string,
    data: UpdateTenantInput,
    _actor: TenantActor
  ) {
    const existing = await tenantsRepository.findById(id);

    if (!existing) {
      throw new ApiError(404, "Tenant not found", "TENANT_NOT_FOUND");
    }

    const name = data.name.trim();
    const slug = data.slug.toLowerCase().trim();

    const duplicate = await tenantsRepository.findBySlug(slug);

    if (duplicate && duplicate.id !== id) {
      throw new ApiError(409, "Tenant slug already exists", "TENANT_SLUG_EXISTS");
    }

    const updated = await tenantsRepository.update(id, {
      name,
      slug,
    });

    if (!updated) {
      throw new ApiError(404, "Tenant not found", "TENANT_NOT_FOUND");
    }

    return updated;
  },

  // Activate, deactivate or suspend tenant
  async updateStatus(
    id: string,
    status: "active" | "inactive" | "suspended",
    actor: TenantActor
  ) {
    const existing = await tenantsRepository.findById(id);

    if (!existing) {
      throw new ApiError(404, "Tenant not found", "TENANT_NOT_FOUND");
    }

    // Protect the actor's currently assigned tenant
    if (existing.id === actor.tenantId && status !== "active") {
      throw new ApiError(
        400,
        "You cannot deactivate or suspend your own tenant",
        "SELF_TENANT_STATUS_CHANGE_NOT_ALLOWED"
      );
    }

    const updated = await tenantsRepository.setStatus(id, status);

    if (!updated) {
      throw new ApiError(404, "Tenant not found", "TENANT_NOT_FOUND");
    }

    return updated;
  },
};
