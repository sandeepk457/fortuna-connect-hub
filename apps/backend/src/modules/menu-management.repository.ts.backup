import { pool } from "../config/database.js";

export const menuManagementRepository = {
  async findAll(tenantId: string, scope: string, includeInactive: boolean) {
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
       ORDER BY m.sort_order, m.menu_label`,
      [tenantId, scope, includeInactive]
    );

    return result.rows;
  },

  async findById(tenantId: string, menuId: string) {
    const result = await pool.query(
      `SELECT *
       FROM connecthub_menus
       WHERE tenant_id = $1 AND menu_id = $2`,
      [tenantId, menuId]
    );

    return result.rows[0] ?? null;
  },

  async create(tenantId: string, actorId: string, data: any) {
    const result = await pool.query(
      `INSERT INTO connecthub_menus (
         tenant_id, parent_menu_id, menu_label, menu_key,
         route_path, icon_name, menu_level, sort_order,
         phase, is_active, is_visible, created_by, updated_by,
         menu_scope
       )
       VALUES (
         $1, $2, $3, $4, $5, $6,
         CASE WHEN $2::uuid IS NULL THEN 1 ELSE 2 END,
         $7, $8, $9, $10, $11, $11, $12
       )
       RETURNING *`,
      [
        tenantId,
        data.parentMenuId ?? null,
        data.menuLabel,
        data.menuKey,
        data.routePath ?? null,
        data.iconName ?? null,
        data.sortOrder,
        data.phase ?? null,
        data.isActive,
        data.isVisible,
        actorId,
        data.menuScope,
      ]
    );

    return result.rows[0];
  },

  async update(
    tenantId: string,
    actorId: string,
    menuId: string,
    data: any
  ) {
    const result = await pool.query(
      `UPDATE connecthub_menus
       SET
         menu_label = COALESCE($1, menu_label),
         menu_key = COALESCE($2, menu_key),
         parent_menu_id = CASE WHEN $3 THEN $4::uuid ELSE parent_menu_id END,
         route_path = CASE WHEN $5 THEN $6 ELSE route_path END,
         icon_name = CASE WHEN $7 THEN $8 ELSE icon_name END,
         sort_order = COALESCE($9, sort_order),
         phase = CASE WHEN $10 THEN $11 ELSE phase END,
         is_active = COALESCE($12, is_active),
         is_visible = COALESCE($13, is_visible),
         updated_by = $14,
         updated_at = NOW()
       WHERE tenant_id = $15 AND menu_id = $16
       RETURNING *`,
      [
        data.menuLabel ?? null,
        data.menuKey ?? null,
        Object.hasOwn(data, "parentMenuId"),
        data.parentMenuId ?? null,
        Object.hasOwn(data, "routePath"),
        data.routePath ?? null,
        Object.hasOwn(data, "iconName"),
        data.iconName ?? null,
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

    return result.rows[0] ?? null;
  },

  async deactivate(tenantId: string, actorId: string, menuId: string) {
    const result = await pool.query(
      `UPDATE connecthub_menus
       SET is_active = FALSE,
           updated_by = $1,
           updated_at = NOW()
       WHERE tenant_id = $2 AND menu_id = $3
       RETURNING *`,
      [actorId, tenantId, menuId]
    );

    return result.rows[0] ?? null;
  },

  async reorder(tenantId: string, scope: string, items: any[]) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      for (const item of items) {
        const result = await client.query(
          `UPDATE connecthub_menus
           SET sort_order = $1,
               parent_menu_id = CASE
                 WHEN $2 THEN $3::uuid
                 ELSE parent_menu_id
               END,
               menu_level = CASE
                 WHEN $2 AND $3::uuid IS NULL THEN 1
                 WHEN $2 THEN 2
                 ELSE menu_level
               END,
               updated_at = NOW()
           WHERE tenant_id = $4
             AND menu_scope = $5
             AND menu_id = $6`,
          [
            item.sortOrder,
            Object.hasOwn(item, "parentMenuId"),
            item.parentMenuId ?? null,
            tenantId,
            scope,
            item.menuId,
          ]
        );

        if (result.rowCount !== 1) {
          throw new Error("Invalid menu in reorder request");
        }
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  async savePermissions(menuId: string, permissions: any[]) {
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
          [menuId, permission.roleId, permission.canView]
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
