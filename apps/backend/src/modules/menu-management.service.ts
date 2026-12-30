
import { ApiError } from "../utils/ApiError.js";

import { menuManagementRepository } from "./menu-management.repository.js";

import type {
  MenuCreateInput,
  MenuUpdateInput,
} from "./menu-management.validator.js";

type Actor = {
  id: string;
  tenantId: string;
  role: string;
};

type MenuRow = {
  menu_id: string;
  parent_menu_id: string | null;
  menu_level: number;
  menu_scope: string;
};

function validateHierarchy(
  rows: MenuRow[],
  menuId: string,
  newParentMenuId: string | null
) {
  const menuMap = new Map(
    rows.map((row) => [row.menu_id, row])
  );

  const existing = menuMap.get(menuId);

  if (!existing) {
    throw new ApiError(
      404,
      "Menu not found",
      "MENU_NOT_FOUND"
    );
  }

  if (newParentMenuId === menuId) {
    throw new ApiError(
      400,
      "A menu cannot be its own parent",
      "INVALID_PARENT"
    );
  }

  if (newParentMenuId) {
    const parent = menuMap.get(newParentMenuId);

    if (!parent || parent.menu_scope !== existing.menu_scope) {
      throw new ApiError(
        400,
        "Invalid parent menu",
        "INVALID_PARENT"
      );
    }
  }

  // Build the proposed parent relationship without modifying
  // the database.
  const parentMap = new Map<string, string | null>();

  for (const row of rows) {
    parentMap.set(
      row.menu_id,
      row.menu_id === menuId
        ? newParentMenuId
        : row.parent_menu_id
    );
  }

  // Calculate the new menu's depth by walking its ancestors.
  let newLevel = 1;
  let currentParent = newParentMenuId;

  const visited = new Set<string>([menuId]);

  while (currentParent) {
    if (visited.has(currentParent)) {
      throw new ApiError(
        400,
        "Circular menu hierarchy is not allowed",
        "CIRCULAR_MENU_HIERARCHY"
      );
    }

    visited.add(currentParent);

    const parent = menuMap.get(currentParent);

    if (!parent) {
      throw new ApiError(
        400,
        "Invalid parent menu reference",
        "INVALID_PARENT"
      );
    }

    if (parent.menu_scope !== existing.menu_scope) {
      throw new ApiError(
        400,
        "Parent menu must belong to the same scope",
        "INVALID_PARENT"
      );
    }

    newLevel += 1;
    currentParent = parentMap.get(currentParent) ?? null;
  }

  // Calculate the maximum descendant depth so moving a parent
  // cannot push its existing children beyond Level 3.
  const childrenMap = new Map<string, string[]>();

  for (const [childId, parentId] of parentMap.entries()) {
    if (!parentId) continue;

    const children = childrenMap.get(parentId) ?? [];

    children.push(childId);

    childrenMap.set(parentId, children);
  }

  function getSubtreeHeight(
    currentId: string,
    path = new Set<string>()
  ): number {
    if (path.has(currentId)) {
      throw new ApiError(
        400,
        "Circular menu hierarchy is not allowed",
        "CIRCULAR_MENU_HIERARCHY"
      );
    }

    const nextPath = new Set(path);
    nextPath.add(currentId);

    const children = childrenMap.get(currentId) ?? [];

    if (children.length === 0) {
      return 1;
    }

    return (
      1 +
      Math.max(
        ...children.map((childId) =>
          getSubtreeHeight(childId, nextPath)
        )
      )
    );
  }

  const subtreeHeight = getSubtreeHeight(menuId);

  if (newLevel + subtreeHeight - 1 > 3) {
    throw new ApiError(
      400,
      "Maximum menu depth is 3 levels. This change would exceed the allowed hierarchy.",
      "MAX_MENU_DEPTH"
    );
  }
}

export const menuManagementService = {
  async list(
    actor: Actor,
    scope: string,
    includeInactive: boolean
  ) {
    const rows = await menuManagementRepository.findAll(
      actor.tenantId,
      scope,
      includeInactive
    );

    const map = new Map<string, any>();

    for (const row of rows) {
      map.set(row.menu_id, {
        ...row,
        children: [],
      });
    }

    const tree: any[] = [];

    for (const row of rows) {
      const node = map.get(row.menu_id);

      if (row.parent_menu_id && map.has(row.parent_menu_id)) {
        map.get(row.parent_menu_id).children.push(node);
      } else {
        tree.push(node);
      }
    }

    return tree;
  },

  async create(actor: Actor, data: MenuCreateInput) {
    if (data.parentMenuId) {
      const parent = await menuManagementRepository.findById(
        actor.tenantId,
        data.parentMenuId
      );

      if (!parent || parent.menu_scope !== data.menuScope) {
        throw new ApiError(
          400,
          "Invalid parent menu",
          "INVALID_PARENT"
        );
      }

      if (Number(parent.menu_level) >= 3) {
        throw new ApiError(
          400,
          "Maximum menu depth reached",
          "MAX_MENU_DEPTH"
        );
      }
    }

    return menuManagementRepository.create(
      actor.tenantId,
      actor.id,
      data
    );
  },

  async update(
    actor: Actor,
    menuId: string,
    data: MenuUpdateInput
  ) {
    const existing = await menuManagementRepository.findById(
      actor.tenantId,
      menuId
    );

    if (!existing) {
      throw new ApiError(
        404,
        "Menu not found",
        "MENU_NOT_FOUND"
      );
    }

    // Validate hierarchy only when parentMenuId is supplied.
    if (Object.hasOwn(data, "parentMenuId")) {
      const rows = await menuManagementRepository.findAll(
        actor.tenantId,
        existing.menu_scope,
        true
      );

      validateHierarchy(
        rows as MenuRow[],
        menuId,
        data.parentMenuId ?? null
      );
    }

    const updated = await menuManagementRepository.update(
      actor.tenantId,
      actor.id,
      menuId,
      data
    );

    if (!updated) {
      throw new ApiError(
        404,
        "Menu not found",
        "MENU_NOT_FOUND"
      );
    }

    return updated;
  },

  async remove(actor: Actor, menuId: string) {
    const existing = await menuManagementRepository.findById(
      actor.tenantId,
      menuId
    );

    if (!existing) {
      throw new ApiError(
        404,
        "Menu not found",
        "MENU_NOT_FOUND"
      );
    }

    return menuManagementRepository.deactivate(
      actor.tenantId,
      actor.id,
      menuId
    );
  },

  async reorder(
    actor: Actor,
    scope: string,
    items: any[]
  ) {
    return menuManagementRepository.reorder(
      actor.tenantId,
      scope,
      items
    );
  },

  async permissions(
    actor: Actor,
    menuId: string,
    permissions: any[]
  ) {
    const menu = await menuManagementRepository.findById(
      actor.tenantId,
      menuId
    );

    if (!menu) {
      throw new ApiError(
        404,
        "Menu not found",
        "MENU_NOT_FOUND"
      );
    }

    return menuManagementRepository.savePermissions(
      menuId,
      permissions
    );
  },
};
