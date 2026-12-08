
import { z } from "zod";

export const createUserSchema = z.object({
  username: z.string().trim().min(3).max(50),
  email: z.string().trim().email().max(150),
  fullName: z.string().trim().min(2).max(150),
  roleId: z.number().int().positive(),
});

export const updateUserSchema = z.object({
  username: z.string().trim().min(3).max(50),
  email: z.string().trim().email().max(150),
  fullName: z.string().trim().min(2).max(150),
  roleId: z.number().int().positive(),
});

export const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

export const userIdSchema = z.string().uuid();

// Users list query validation
export const userListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(150).default(""),
  status: z
    .enum(["all", "active", "inactive", "locked"])
    .default("all"),
  roleId: z.preprocess(
    (value) => {
      if (value === undefined || value === null || value === "") {
        return null;
      }

      return Number(value);
    },
    z.number().int().positive().nullable()
  ),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserListQueryInput = z.infer<typeof userListQuerySchema>;
