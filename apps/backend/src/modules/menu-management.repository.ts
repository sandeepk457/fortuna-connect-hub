
import { pool } from "../config/database.js";
import type { PoolClient } from "pg";

type MenuNode = {
  menu_id: string;
  parent_menu_id: string | null;
  menu_level: number;
  menu_scope: string;
  tenant_id: string;
  sort_order: number;
};

type HierarchyNode = {
  menuId: string;
  parentMenuId: string | null;
};

function calculateMenuLevels(
  nodes: HierarchyNode[]
): Map<string, number> {
  const nodeMap = new Map<string, HierarchyNode>(
    nodes.map((node) => [node.menuId, node])
  );

  const levels = new Map<string, number>();

  function getLevel(
    menuId: string,
    visiting = new Set<string>()
  ): number {
    const cached = levels.get(menuId);

    if (cached !== undefined) {
      return cached;
    }

    const node = nodeMap.get(menuId);

    if (!node) {
      throw new Error("Invalid parent menu reference");
    }

    if (visiting.has(menuId)) {
      throw new Error("Circular menu hierarchy detected");
    }

    visiting.add(menuId);

    let level = 1;

    if (node.parentMenuId) {
      level = getLevel(node.parentMenuId, visiting) + 1;
    }

    visiting.delete(menuId);

    if (level > 3) {
      throw new Error("Maximum menu depth exceeded");
    }

    levels.set(menuId, level);

    return level;
  }

  for (const node of nodes) {
    getLevel(node.menuId);
  }

  return levels;
}

async function getScopedMenus(
  client: PoolClient,
  tenantId: string,
  scope: string
): Promise<MenuNode[]> {
  const result = await client.query<MenuNode>(
    `SELECT
       menu_id,
       parent_menu_id,
       menu_level,
       menu_scope,
       tenant_id,
       sort_order
     FROM connecthub_menus
     WHERE tenant_id = $1
       AND menu_scope = $2
     FOR UPDATE`,
    [tenantId, scope]
  );

  return result.rows;
}

export const menuManagementRepository = {
  async findAll(
    tenantId: string,
    scope: string,
    includeInactive: boolean
  ) {
    const result = await pool.query(
      `SELECT
         m.*,
         COALESCE(
           json_agg(
             json_build_object(
               'roleId', p.role_id,
               'canView', p.can_view
             )
           ) FILTER (WHERE p.permission_id IS NOT NULL),
           '[]'::json
         ) AS permissions
       FROM connecthub_menus m
       LEFT JOIN connecthub_menu_role_permissions p
         ON p.menu_id = m.menu_id
       WHERE m.tenant_id = $1
         AND m.menu_scope = $2
         AND ($3::boolean = TRUE OR m.is_active = TRUE)
       GROUP BY m.menu_id
       ORDER BY m.menu_level, m.sort_order, m.menu_label`,
      [tenantId, scope, includeInactive]
    );

    return result.rows;
  },

  async findById(tenantId: string, menuId: string) {
    const result = await pool.query(
      `SELECT *
       FROM connecthub_menus
       WHERE tenant_id = $1
         AND menu_id = $2`,
      [tenantId, menuId]
    );

    return result.rows[0] ?? null;
  },

  async create(tenantId: string, actorId: string, data: any) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      let menuLevel = 1;

      if (data.parentMenuId) {
        const parentResult = await client.query(
          `SELECT menu_id, menu_level, menu_scope
           FROM connecthub_menus
           WHERE tenant_id = $1
             AND menu_id = $2
           FOR UPDATE`,
          [tenantId, data.parentMenuId]
        );

        const parent = parentResult.rows[0];

        if (!parent || parent.menu_scope !== data.menuScope) {
          throw new Error("Invalid parent menu");
        }

        menuLevel = Number(parent.menu_level) + 1;

        if (menuLevel > 3) {
          throw new Error("Maximum menu depth exceeded");
        }
      }

      const result = await client.query(
        `INSERT INTO connecthub_menus (
           tenant_id,
           parent_menu_id,
           menu_label,
           menu_key,
           route_path,
           icon_name,
           menu_level,
           sort_order,
           phase,
           is_active,
           is_visible,
           created_by,
           updated_by,
           menu_scope
         )
         VALUES (
           $1, $2, $3, $4, $5, $6, $7,
           $8, $9, $10, $11, $12, $12, $13
         )
         RETURNING *`,
        [
          tenantId,
          data.parentMenuId ?? null,
          data.menuLabel,
          data.menuKey,
          data.routePath ?? null,
          data.iconName ?? null,
          menuLevel,
          data.sortOrder,
          data.phase ?? null,
          data.isActive,
          data.isVisible,
          actorId,
          data.menuScope,
        ]
      );

      await client.query("COMMIT");

      return result.rows[0];
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  async update(
    tenantId: string,
    actorId: string,
    menuId: string,
    data: any
  ) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const existingResult = await client.query(
        `SELECT *
         FROM connecthub_menus
         WHERE tenant_id = $1
           AND menu_id = $2
         FOR UPDATE`,
        [tenantId, menuId]
      );

      const existing = existingResult.rows[0];

      if (!existing) {
        await client.query("ROLLBACK");
        return null;
      }

      const scope = existing.menu_scope;

      const menus = await getScopedMenus(client, tenantId, scope);

      const parentMenuId = Object.hasOwn(data, "parentMenuId")
        ? data.parentMenuId ?? null
        : existing.parent_menu_id;

      if (parentMenuId === menuId) {
        throw new Error("A menu cannot be its own parent");
      }

      const nodes: HierarchyNode[] = menus.map((menu) => ({
        menuId: menu.menu_id,
        parentMenuId:
          menu.menu_id === menuId
            ? parentMenuId
            : menu.parent_menu_id,
      }));

      if (
        parentMenuId &&
        !nodes.some((node) => node.menuId === parentMenuId)
      ) {
        throw new Error("Invalid parent menu");
      }

      const levels = calculateMenuLevels(nodes);
      const menuLevel = levels.get(menuId);

      if (!menuLevel) {
        throw new Error("Unable to calculate menu level");
      }

      const result = await client.query(
        `UPDATE connecthub_menus
         SET
           menu_label = COALESCE($1, menu_label),
           menu_key = COALESCE($2, menu_key),
           parent_menu_id = $3,
           route_path = CASE
             WHEN $4 THEN $5
             ELSE route_path
           END,
           icon_name = CASE
             WHEN $6 THEN $7
             ELSE icon_name
           END,
           menu_level = $8,
           sort_order = COALESCE($9, sort_order),
           phase = CASE
             WHEN $10 THEN $11
             ELSE phase
           END,
           is_active = COALESCE($12, is_active),
           is_visible = COALESCE($13, is_visible),
           updated_by = $14,
           updated_at = NOW()
         WHERE tenant_id = $15
           AND menu_id = $16
         RETURNING *`,
        [
          data.menuLabel ?? null,
          data.menuKey ?? null,
          parentMenuId,
          Object.hasOwn(data, "routePath"),
          data.routePath ?? null,
          Object.hasOwn(data, "iconName"),
          data.iconName ?? null,
          menuLevel,
          data.sortOrder ?? null,
          Object.hasOwn(data, "phase"),
          data.phase ?? null,
          data.isActive ?? null,
          data.isVisible ?? null,
          actorId,
          tenantId,
          menuId,
        ]
      );

      // Recalculate the levels of descendants as well.
      for (const [id, level] of levels.entries()) {
        if (id === menuId) continue;

        await client.query(
          `UPDATE connecthub_menus
           SET menu_level = $1,
               updated_at = NOW()
           WHERE tenant_id = $2
             AND menu_id = $3`,
          [level, tenantId, id]
        );
      }

      await client.query("COMMIT");

      return result.rows[0] ?? null;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  async deactivate(
    tenantId: string,
    actorId: string,
    menuId: string
  ) {
    const result = await pool.query(
      `UPDATE connecthub_menus
       SET is_active = FALSE,
           updated_by = $1,
           updated_at = NOW()
       WHERE tenant_id = $2
         AND menu_id = $3
       RETURNING *`,
      [actorId, tenantId, menuId]
    );

    return result.rows[0] ?? null;
  },

  async reorder(
    tenantId: string,
    scope: string,
    items: any[]
  ) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const menus = await getScopedMenus(
        client,
        tenantId,
        scope
      );

      const menuMap = new Map(
        menus.map((menu) => [menu.menu_id, menu])
      );

      const itemMap = new Map<string, any>();

      for (const item of items) {
        if (!menuMap.has(item.menuId)) {
          throw new Error("Invalid menu in reorder request");
        }

        itemMap.set(item.menuId, item);
      }

      const nodes: HierarchyNode[] = menus.map((menu) => {
        const item = itemMap.get(menu.menu_id);

        return {
          menuId: menu.menu_id,
          parentMenuId: item &&
            Object.hasOwn(item, "parentMenuId")
              ? item.parentMenuId ?? null
              : menu.parent_menu_id,
        };
      });

      // Validate all parent references and calculate final levels
      // before changing any database records.
      for (const node of nodes) {
        if (
          node.parentMenuId &&
          !menuMap.has(node.parentMenuId)
        ) {
          throw new Error("Invalid parent menu in reorder request");
        }
      }

      const levels = calculateMenuLevels(nodes);

      // Apply final hierarchy and ordering.
      // Each row receives its parent and level together so the
      // existing database CHECK constraints remain satisfied.
      for (const node of nodes) {
        const item = itemMap.get(node.menuId);
        const existing = menuMap.get(node.menuId)!;
        const level = levels.get(node.menuId)!;

        await client.query(
          `UPDATE connecthub_menus
           SET parent_menu_id = $1,
               menu_level = $2,
               sort_order = $3,
               updated_at = NOW()
           WHERE tenant_id = $4
             AND menu_scope = $5
             AND menu_id = $6`,
          [
            node.parentMenuId,
            level,
            item?.sortOrder ?? existing.sort_order,
            tenantId,
            scope,
            node.menuId,
          ]
        );
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  async savePermissions(
    menuId: string,
    permissions: any[]
  ) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      await client.query(
        `DELETE FROM connecthub_menu_role_permissions
         WHERE menu_id = $1`,
        [menuId]
      );

      for (const permission of permissions) {
        await client.query(
          `INSERT INTO connecthub_menu_role_permissions
             (menu_id, role_id, can_view)
           VALUES ($1, $2, $3)`,
          [
            menuId,
            permission.roleId,
            permission.canView,
          ]
        );
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
};
