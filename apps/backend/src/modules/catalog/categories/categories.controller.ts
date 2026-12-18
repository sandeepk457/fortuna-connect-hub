
import type { Request, Response } from "express";
import { categoriesService } from "./categories.service.js";
import {
  categoryIdSchema,
  categoryListQuerySchema,
  createCategorySchema,
  updateCategorySchema,
  updateCategoryStatusSchema,
} from "./categories.validator.js";
import { ApiError } from "../../../utils/ApiError.js";
import { ApiResponse } from "../../../utils/ApiResponse.js";

type CategoryActor = {
  id: string;
  tenantId: string;
  role: string;
};

function getActor(req: Request): CategoryActor {
  const currentUser = (
    req as Request & { currentUser?: CategoryActor }
  ).currentUser;

  if (!currentUser) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }

  return currentUser;
}

function getId(value: string | string[]) {
  if (typeof value !== "string") {
    throw new ApiError(400, "Invalid category ID", "INVALID_CATEGORY_ID");
  }

  const parsed = categoryIdSchema.safeParse(value);

  if (!parsed.success) {
    throw new ApiError(400, "Invalid category ID", "INVALID_CATEGORY_ID");
  }

  return parsed.data;
}

export const categoriesController = {
  async list(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = categoryListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid category list parameters",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const { page, limit, search, status } = parsed.data;

    const result = await categoriesService.getCategories(
      actor,
      search,
      page,
      limit,
      status
    );

    res.status(200).json(
      new ApiResponse(
        "Categories retrieved successfully",
        result.categories,
        {
          ...result.pagination,
          stats: result.stats,
        }
      )
    );
  },

  async getById(req: Request, res: Response) {
    const category = await categoriesService.getCategory(
      getActor(req),
      getId(req.params.id)
    );

    res.status(200).json(
      new ApiResponse("Category retrieved successfully", category)
    );
  },

  async create(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = createCategorySchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid category details",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const category = await categoriesService.createCategory(
      parsed.data,
      actor
    );

    res.status(201).json(
      new ApiResponse("Category created successfully", category)
    );
  },

  async update(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = updateCategorySchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid category details",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const category = await categoriesService.updateCategory(
      getId(req.params.id),
      parsed.data,
      actor
    );

    res.status(200).json(
      new ApiResponse("Category updated successfully", category)
    );
  },

  async updateStatus(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = updateCategoryStatusSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid category status",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const category = await categoriesService.updateStatus(
      getId(req.params.id),
      parsed.data.status,
      actor
    );

    res.status(200).json(
      new ApiResponse("Category status updated successfully", category)
    );
  },
};
