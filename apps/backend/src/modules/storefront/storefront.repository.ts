
import { pool } from "../../config/database.js";

export type StorefrontContentType =
  | "products"
  | "categories"
  | "pricing"
  | "promotions"
  | "banners"
  | "website_content";

export interface StorefrontTenant {
  id: string;
  name: string;
  slug: string;
}

export interface PublishedContentRecord {
  publishing_record_id: string;
  content_type: StorefrontContentType;
  source_id: string;
  title: string | null;
  version_id: string;
  version_number: number;
  content_snapshot: Record<string, unknown>;
  published_at: Date | null;
}

export const storefrontRepository = {
  // Resolve an active tenant using its public slug.
  async findActiveTenant(
    slug: string
  ): Promise<StorefrontTenant | null> {
    const result = await pool.query<StorefrontTenant>(
      `SELECT
          id,
          name,
          slug
       FROM tenants
       WHERE LOWER(slug) = LOWER($1)
         AND status = 'active'
       LIMIT 1`,
      [slug.trim()]
    );

    return result.rows[0] ?? null;
  },

  // Retrieve the latest published version for each record.
  async findPublishedContent(
    tenantId: string,
    contentType: StorefrontContentType
  ): Promise<PublishedContentRecord[]> {
    const result = await pool.query<PublishedContentRecord>(
      `SELECT
          pr.id AS publishing_record_id,
          pr.content_type,
          pr.source_id,
          pr.title,
          pv.id AS version_id,
          pv.version_number,
          pv.content_snapshot,
          pv.published_at
       FROM publishing_records pr
       JOIN LATERAL (
          SELECT
              v.id,
              v.version_number,
              v.content_snapshot,
              v.published_at
          FROM publishing_versions v
          WHERE v.publishing_record_id = pr.id
            AND v.tenant_id = pr.tenant_id
            AND v.status = 'published'
          ORDER BY
              v.version_number DESC,
              v.published_at DESC NULLS LAST
          LIMIT 1
       ) pv ON TRUE
       WHERE pr.tenant_id = $1
         AND pr.content_type = $2
         AND pr.status = 'published'
       ORDER BY
          pr.updated_at DESC,
          pr.created_at DESC`,
      [tenantId, contentType]
    );

    return result.rows;
  },

  // Retrieve one published website page using its slug.
  async findPublishedPage(
    tenantId: string,
    pageSlug: string
  ): Promise<PublishedContentRecord | null> {
    const result = await pool.query<PublishedContentRecord>(
      `SELECT
          pr.id AS publishing_record_id,
          pr.content_type,
          pr.source_id,
          pr.title,
          pv.id AS version_id,
          pv.version_number,
          pv.content_snapshot,
          pv.published_at
       FROM publishing_records pr
       JOIN LATERAL (
          SELECT
              v.id,
              v.version_number,
              v.content_snapshot,
              v.published_at
          FROM publishing_versions v
          WHERE v.publishing_record_id = pr.id
            AND v.tenant_id = pr.tenant_id
            AND v.status = 'published'
          ORDER BY
              v.version_number DESC,
              v.published_at DESC NULLS LAST
          LIMIT 1
       ) pv ON TRUE
       WHERE pr.tenant_id = $1
         AND pr.content_type = 'website_content'
         AND pr.status = 'published'
         AND pv.content_snapshot ->> 'slug' = $2
       LIMIT 1`,
      [tenantId, pageSlug.trim()]
    );

    return result.rows[0] ?? null;
  },


  // Retrieve active and visible WEBSITE navigation menus.
  async findWebsiteMenus(tenantId: string) {
    const result = await pool.query(
      `SELECT
          menu_id,
          parent_menu_id,
          menu_label,
          menu_key,
          route_path,
          menu_level,
          sort_order
       FROM connecthub_menus
       WHERE tenant_id = $1
         AND menu_scope = 'WEBSITE'
         AND is_active = TRUE
         AND is_visible = TRUE
       ORDER BY menu_level ASC, sort_order ASC`,
      [tenantId]
    );

    return result.rows;
  },

};
