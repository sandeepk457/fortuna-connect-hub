
import { z } from "zod";

export const menuIdSchema = z.string().uuid();

export const menuScopeSchema = z.enum(["ADMIN", "WEBSITE"]);

export const menuCreateSchema = z.object({
  menuLabel: z.string().trim().min(1).max(120),
  menuKey: z.string().trim().min(1).max(120)
    .regex(/^[a-z0-9-]+$/),
  menuScope: menuScopeSchema,
  parentMenuId: z.string().uuid().nullable().optional(),
  routePath: z.string().trim().max(255).nullable().optional(),
  iconName: z.string().trim().max(80).nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
  phase: z.string().max(20).nullable().optional(),
  isActive: z.boolean().default(true),
  isVisible: z.boolean().default(true),
});

export const menuUpdateSchema = menuCreateSchema.partial();

export const menuListQuerySchema = z.object({
  scope: menuScopeSchema.default("ADMIN"),
  includeInactive: z.enum(["true", "false"]).default("false"),
});

export const menuReorderSchema = z.object({
  scope: menuScopeSchema,
  items: z.array(
    z.object({
      menuId: z.string().uuid(),
      sortOrder: z.number().int().min(0),
      parentMenuId: z.string().uuid().nullable().optional(),
    })
  ).min(1),
});

export const menuPermissionsSchema = z.object({
  permissions: z.array(
    z.object({
      roleId: z.number().int().positive(),
      canView: z.boolean(),
    })
  ),
});

export type MenuCreateInput = z.infer<typeof menuCreateSchema>;
export type MenuUpdateInput = z.infer<typeof menuUpdateSchema>;
