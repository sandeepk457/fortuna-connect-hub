
import { categoriesRepository } from "./categories.repository.js";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./categories.validator.js";
import { ApiError } from "../../../utils/ApiError.js";

type CategoryActor = {
  id: string;
  tenantId: string;
  role: string;
};

function createSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const categoriesService = {
  async getCategories(
    actor: CategoryActor,
    search = "",
    page = 1,
    limit = 8,
    status = "all"
  ) {
    const safePage = Math.max(1, Math.floor(page || 1));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit || 8)));

    const result = await categoriesRepository.findAll(
      actor.tenantId,
      search.trim(),
      status,
      safeLimit,
      (safePage - 1) * safeLimit
    );

    return {
      categories: result.categories,
      stats: result.stats,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: result.total,
        totalPages: Math.ceil(result.total / safeLimit),
      },
    };
  },

  async getCategory(actor: CategoryActor, id: string) {
    const category = await categoriesRepository.findById(
      actor.tenantId,
      id
    );

    if (!category) {
      throw new ApiError(404, "Category not found", "CATEGORY_NOT_FOUND");
    }

    return category;
  },

  async createCategory(data: CreateCategoryInput, actor: CategoryActor) {
    const name = data.name.trim();
    const code = data.code.trim().toUpperCase();
    const parentId = data.parentId ?? null;

    const duplicateName = await categoriesRepository.findByName(
      actor.tenantId,
      name
    );

    if (duplicateName) {
      throw new ApiError(
        409,
        "Category name already exists",
        "CATEGORY_NAME_EXISTS"
      );
    }

    const duplicateCode = await categoriesRepository.findByCode(
      actor.tenantId,
      code
    );

    if (duplicateCode) {
      throw new ApiError(
        409,
        "Category code already exists",
        "CATEGORY_CODE_EXISTS"
      );
    }

    if (parentId) {
      const parent = await categoriesRepository.findParent(
        actor.tenantId,
        parentId
      );

      if (!parent) {
        throw new ApiError(
          400,
          "Parent category not found in this tenant",
          "INVALID_PARENT_CATEGORY"
        );
      }

      if (parent.status !== "active") {
        throw new ApiError(
          400,
          "Parent category must be active",
          "PARENT_CATEGORY_INACTIVE"
        );
      }
    }

    const id = await categoriesRepository.create(actor.tenantId, {
      code,
      name,
      slug: createSlug(name),
      description: data.description.trim(),
      parentId,
      status: data.status,
    });

    return this.getCategory(actor, id);
  },

  async updateCategory(
    id: string,
    data: UpdateCategoryInput,
    actor: CategoryActor
  ) {
    const existing = await categoriesRepository.findById(
      actor.tenantId,
      id
    );

    if (!existing) {
      throw new ApiError(404, "Category not found", "CATEGORY_NOT_FOUND");
    }

    const name = data.name.trim();
    const code = data.code.trim().toUpperCase();
    const parentId = data.parentId ?? null;

    if (parentId === id) {
      throw new ApiError(
        400,
        "A category cannot be its own parent",
        "INVALID_PARENT_CATEGORY"
      );
    }

    const duplicateName = await categoriesRepository.findByName(
      actor.tenantId,
      name,
      id
    );

    if (duplicateName) {
      throw new ApiError(
        409,
        "Category name already exists",
        "CATEGORY_NAME_EXISTS"
      );
    }

    const duplicateCode = await categoriesRepository.findByCode(
      actor.tenantId,
      code,
      id
    );

    if (duplicateCode) {
      throw new ApiError(
        409,
        "Category code already exists",
        "CATEGORY_CODE_EXISTS"
      );
    }

    if (parentId) {
      const parent = await categoriesRepository.findParent(
        actor.tenantId,
        parentId
      );

      if (!parent) {
        throw new ApiError(
          400,
          "Parent category not found in this tenant",
          "INVALID_PARENT_CATEGORY"
        );
      }

      if (parent.status !== "active") {
        throw new ApiError(
          400,
          "Parent category must be active",
          "PARENT_CATEGORY_INACTIVE"
        );
      }
    }

    const updated = await categoriesRepository.update(
      actor.tenantId,
      id,
      {
        code,
        name,
        slug: createSlug(name),
        description: data.description.trim(),
        parentId,
        status: data.status,
      }
    );

    if (!updated) {
      throw new ApiError(404, "Category not found", "CATEGORY_NOT_FOUND");
    }

    return this.getCategory(actor, id);
  },

  async updateStatus(
    id: string,
    status: "active" | "inactive" | "draft",
    actor: CategoryActor
  ) {
    const existing = await categoriesRepository.findById(
      actor.tenantId,
      id
    );

    if (!existing) {
      throw new ApiError(404, "Category not found", "CATEGORY_NOT_FOUND");
    }

    const updated = await categoriesRepository.setStatus(
      actor.tenantId,
      id,
      status
    );

    if (!updated) {
      throw new ApiError(404, "Category not found", "CATEGORY_NOT_FOUND");
    }

    return this.getCategory(actor, id);
  },
};
