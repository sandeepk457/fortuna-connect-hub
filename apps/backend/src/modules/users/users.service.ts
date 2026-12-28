
import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
import { usersRepository } from "./users.repository.js";
import type { UserListFilters } from "./users.repository.js";
import {
  type CreateUserInput,
  type UpdateUserInput,
} from "./users.validator.js";
import { ApiError } from "../../utils/ApiError.js";

export const usersService = {
  // Retrieve all active roles for User Master dropdown
  async getRoles() {
    return await usersRepository.findAllRoles();
  },

  // Retrieve users with search, filters and pagination
  async getUsers(
    search = "",
    page = 1,
    limit = 20,
    filters: UserListFilters = {}
  ) {
    const safePage = Math.max(
      1,
      Math.floor(Number.isFinite(page) ? page : 1)
    );

    const safeLimit = Math.min(
      100,
      Math.max(1, Math.floor(Number.isFinite(limit) ? limit : 20))
    );

    const safeSearch = search.trim();

    const safeStatus = filters.status ?? "all";

    const safeRoleId =
      filters.roleId != null && Number.isInteger(filters.roleId) && filters.roleId > 0
        ? filters.roleId
        : null;

    const result = await usersRepository.findAll(
      safeSearch,
      safeLimit,
      (safePage - 1) * safeLimit,
      {
        status: safeStatus,
        roleId: safeRoleId,
      }
    );

    return {
      users: result.users,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: result.total,
        totalPages: Math.ceil(result.total / safeLimit),
      },
    };
  },

  // Retrieve user by ID
  async getUser(id: string) {
    const user = await usersRepository.findById(id);

    if (!user) {
      throw new ApiError(404, "User not found", "USER_NOT_FOUND");
    }

    return user;
  },

  // Create new user
  async createUser(
    data: CreateUserInput,
    actor: {
      id: string;
      tenantId: string;
      role: string;
    }
  ) {
    if (
      data.roleId === 1 &&
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new ApiError(
        403,
        "Only SUPER_ADMIN can create another SUPER_ADMIN",
        "FORBIDDEN"
      );
    }

    const email = data.email.toLowerCase().trim();
    const username = data.username.trim();
    const fullName = data.fullName.trim();

    if (await usersRepository.findByEmail(email)) {
      throw new ApiError(409, "Email already exists", "EMAIL_EXISTS");
    }

    if (await usersRepository.findByUsername(username)) {
      throw new ApiError(409, "Username already exists", "USERNAME_EXISTS");
    }

    if (!(await usersRepository.roleExists(data.roleId))) {
      throw new ApiError(400, "Invalid role selected", "INVALID_ROLE");
    }

    // Generate an unpredictable temporary password hash.
    // Account remains inactive until invitation/activation is implemented.
    const temporarySecret = randomBytes(48).toString("hex");
    const passwordHash = await bcrypt.hash(temporarySecret, 12);

    const userId = await usersRepository.create({
      username,
      email,
      fullName,
      roleId: data.roleId,
      passwordHash,
      createdBy: actor.id,
      tenantId: actor.tenantId,
    });

    return {
      userId,
      username,
      email,
      fullName,
      roleId: data.roleId,
      isActive: false,
      message: "User created. Account activation is pending.",
    };
  },

  // Update existing user
  async updateUser(
    id: string,
    data: UpdateUserInput,
    actor: { id: string; role: string }
  ) {
    const existing = await usersRepository.findById(id);

    if (!existing) {
      throw new ApiError(404, "User not found", "USER_NOT_FOUND");
    }

    if (
      existing.role_id === 1 &&
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new ApiError(403, "Cannot modify a SUPER_ADMIN", "FORBIDDEN");
    }

    if (
      data.roleId === 1 &&
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new ApiError(
        403,
        "Only SUPER_ADMIN can assign this role",
        "FORBIDDEN"
      );
    }

    const email = data.email.toLowerCase().trim();
    const username = data.username.trim();
    const fullName = data.fullName.trim();

    const duplicateEmail = await usersRepository.findByEmail(email);

    if (duplicateEmail && duplicateEmail.user_id !== id) {
      throw new ApiError(409, "Email already exists", "EMAIL_EXISTS");
    }

    const duplicateUsername =
      await usersRepository.findByUsername(username);

    if (duplicateUsername && duplicateUsername.user_id !== id) {
      throw new ApiError(409, "Username already exists", "USERNAME_EXISTS");
    }

    if (!(await usersRepository.roleExists(data.roleId))) {
      throw new ApiError(400, "Invalid role selected", "INVALID_ROLE");
    }

    const updatedUser = await usersRepository.update(
      id,
      {
        username,
        email,
        fullName,
        roleId: data.roleId,
      },
      actor.id
    );

    if (!updatedUser) {
      throw new ApiError(404, "User not found", "USER_NOT_FOUND");
    }

    return updatedUser;
  },

  // Activate or deactivate user
  async updateStatus(
    id: string,
    isActive: boolean,
    actor: { id: string; role: string }
  ) {
    const existing = await usersRepository.findById(id);

    if (!existing) {
      throw new ApiError(404, "User not found", "USER_NOT_FOUND");
    }

    if (existing.user_id === actor.id && !isActive) {
      throw new ApiError(
        400,
        "You cannot deactivate your own account",
        "SELF_DEACTIVATION_NOT_ALLOWED"
      );
    }

    if (
      existing.role_id === 1 &&
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new ApiError(403, "Cannot modify a SUPER_ADMIN", "FORBIDDEN");
    }

    const updatedUser = await usersRepository.setStatus(
      id,
      isActive,
      actor.id
    );

    if (!updatedUser) {
      throw new ApiError(404, "User not found", "USER_NOT_FOUND");
    }

    return updatedUser;
  },

  // Soft delete: preserve history and audit records
  async deleteUser(
    id: string,
    actor: { id: string; role: string }
  ) {
    return this.updateStatus(id, false, actor);
  },
};
