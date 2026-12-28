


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

export const menuManagementService = {
  async list(actor: Actor, scope: string, includeInactive: boolean) {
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
        throw new ApiError(400, "Invalid parent menu", "INVALID_PARENT");
      }

      if (parent.menu_level >= 3) {
        throw new ApiError(400, "Maximum menu depth reached", "MAX_MENU_DEPTH");
      }
    }

    return menuManagementRepository.create(actor.tenantId, actor.id, data);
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
      throw new ApiError(404, "Menu not found", "MENU_NOT_FOUND");
    }

    if (data.parentMenuId === menuId) {
      throw new ApiError(400, "A menu cannot be its own parent", "INVALID_PARENT");
    }

    if (data.parentMenuId) {
      const parent = await menuManagementRepository.findById(
        actor.tenantId,
        data.parentMenuId
      );

      if (!parent || parent.menu_scope !== existing.menu_scope) {
        throw new ApiError(400, "Invalid parent menu", "INVALID_PARENT");
      }
    }

    const updated = await menuManagementRepository.update(
      actor.tenantId,
      actor.id,
      menuId,
      data
    );

    if (!updated) {
      throw new ApiError(404, "Menu not found", "MENU_NOT_FOUND");
    }

    return updated;
  },

  async remove(actor: Actor, menuId: string) {
    const existing = await menuManagementRepository.findById(
      actor.tenantId,
      menuId
    );

    if (!existing) {
      throw new ApiError(404, "Menu not found", "MENU_NOT_FOUND");
    }

    return menuManagementRepository.deactivate(
      actor.tenantId,
      actor.id,
      menuId
    );
  },

  async reorder(actor: Actor, scope: string, items: any[]) {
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
      throw new ApiError(404, "Menu not found", "MENU_NOT_FOUND");
    }

    return menuManagementRepository.savePermissions(menuId, permissions);
  },
};
