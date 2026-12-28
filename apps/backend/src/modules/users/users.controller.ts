
import type { Request, Response } from "express";
import { usersService } from "./users.service.js";
import {
  createUserSchema,
  updateUserSchema,
  updateStatusSchema,
  userIdSchema,
  userListQuerySchema,
} from "./users.validator.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

type Actor = {
  id: string;
  tenantId: string;
  role: string;
};

function getActor(req: Request): Actor {
  const currentUser = (req as Request & { currentUser?: Actor }).currentUser;

  if (!currentUser) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }

  return currentUser;
}

function getId(value: string | string[]) {
  if (typeof value !== "string") {
    throw new ApiError(400, "Invalid user ID", "INVALID_USER_ID");
  }

  const parsed = userIdSchema.safeParse(value);

  if (!parsed.success) {
    throw new ApiError(400, "Invalid user ID", "INVALID_USER_ID");
  }

  return parsed.data;
}

export const usersController = {
  // GET: Retrieve all available user roles
  async listRoles(req: Request, res: Response) {
    getActor(req);

    const roles = await usersService.getRoles();

    res.status(200).json(
      new ApiResponse("Roles retrieved successfully", roles)
    );
  },

  // GET: Retrieve users with search, status, role and pagination
  async list(req: Request, res: Response) {
    getActor(req);

    const parsed = userListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid user list parameters",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const { page, limit, search, status, roleId } = parsed.data;

    const result = await usersService.getUsers(
      search,
      page,
      limit,
      {
        status,
        roleId,
      }
    );

    res.status(200).json(
      new ApiResponse(
        "Users retrieved successfully",
        result.users,
        result.pagination
      )
    );
  },

  // GET: Retrieve user by ID
  async getById(req: Request, res: Response) {
    getActor(req);

    const user = await usersService.getUser(getId(req.params.id));

    res.status(200).json(
      new ApiResponse("User retrieved successfully", user)
    );
  },

  // POST: Create new user
  async create(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = createUserSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid user details",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const user = await usersService.createUser(parsed.data, actor);

    res.status(201).json(
      new ApiResponse("User created successfully", user)
    );
  },

  // PUT: Update user
  async update(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = updateUserSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid user details",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const user = await usersService.updateUser(
      getId(req.params.id),
      parsed.data,
      actor
    );

    res.status(200).json(
      new ApiResponse("User updated successfully", user)
    );
  },

  // PATCH: Activate or deactivate user
  async updateStatus(req: Request, res: Response) {
    const actor = getActor(req);
    const parsed = updateStatusSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid status",
        "VALIDATION_ERROR",
        parsed.error.issues
      );
    }

    const user = await usersService.updateStatus(
      getId(req.params.id),
      parsed.data.isActive,
      actor
    );

    res.status(200).json(
      new ApiResponse("User status updated successfully", user)
    );
  },

  // DELETE: Soft delete (deactivate) user
  async delete(req: Request, res: Response) {
    const actor = getActor(req);

    const user = await usersService.deleteUser(
      getId(req.params.id),
      actor
    );

    res.status(200).json(
      new ApiResponse("User deactivated successfully", user)
    );
  },
};
