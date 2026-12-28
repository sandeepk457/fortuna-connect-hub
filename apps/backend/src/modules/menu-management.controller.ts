import type { Request, Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { menuManagementService } from "./menu-management.service.js";
import {
  menuCreateSchema,
  menuIdSchema,
  menuListQuerySchema,
  menuPermissionsSchema,
  menuReorderSchema,
  menuUpdateSchema,
} from "./menu-management.validator.js";

function getActor(req: Request) {
  const actor = (req as Request & {
    currentUser?: {
      id: string;
      tenantId: string;
      role: string;
    };
  }).currentUser;

  if (!actor) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }

  return actor;
}

function getId(value: string | string[]) {
  const parsed = menuIdSchema.safeParse(value);

  if (!parsed.success) {
    throw new ApiError(400, "Invalid menu ID", "INVALID_MENU_ID");
  }

  return parsed.data;
}

export const menuManagementController = {
  async list(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = menuListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      throw new ApiError(400, "Invalid menu filters", "VALIDATION_ERROR");
    }

    const menus = await menuManagementService.list(
      actor,
      parsed.data.scope,
      parsed.data.includeInactive === "true"
    );

    res.status(200).json(
      new ApiResponse("Menus retrieved successfully", menus)
    );
  },

  async create(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = menuCreateSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid menu details",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const menu = await menuManagementService.create(actor, parsed.data);

    res.status(201).json(
      new ApiResponse("Menu created successfully", menu)
    );
  },

  async update(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = menuUpdateSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid menu details",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const menu = await menuManagementService.update(
      actor,
      getId(req.params.id),
      parsed.data
    );

    res.status(200).json(
      new ApiResponse("Menu updated successfully", menu)
    );
  },

  async remove(req: Request, res: Response) {
    const menu = await menuManagementService.remove(
      getActor(req),
      getId(req.params.id)
    );

    res.status(200).json(
      new ApiResponse("Menu deactivated successfully", menu)
    );
  },

  async reorder(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = menuReorderSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid menu ordering",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    await menuManagementService.reorder(
      actor,
      parsed.data.scope,
      parsed.data.items
    );

    res.status(200).json(
      new ApiResponse("Menu order updated successfully", null)
    );
  },

  async updatePermissions(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = menuPermissionsSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid menu permissions",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    await menuManagementService.permissions(
      actor,
      getId(req.params.id),
      parsed.data.permissions
    );

    res.status(200).json(
      new ApiResponse("Menu permissions updated successfully", null)
    );
  },
};
