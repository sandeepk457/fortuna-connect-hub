
import { pool } from "../../../config/database.js";

export type WebsitePageStatus =
  | "draft"
  | "scheduled"
  | "published"
  | "archived";

export interface WebsitePageRecord {
  id: string;
  tenant_id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: Record<string, unknown>;
  content_html: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
  featured_image_id: string | null;
  featured_image_url: string | null;
  status: WebsitePageStatus;
  published_at: Date | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface WebsitePageFilters {
  search?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export interface WebsitePageData {
  title: string;
  slug: string;
  excerpt?: string | null;
  content?: Record<string, unknown>;
  contentHtml?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
  featuredImageId?: string | null;
  featuredImageUrl?: string | null;
  status?: WebsitePageStatus;
}

const PAGE_SELECT = `
  SELECT
    cp.id,
    cp.tenant_id,
    cp.title,
    cp.slug,
    cp.excerpt,
    cp.content,
    cp.content_html,
    cp.seo_title,
    cp.seo_description,
    cp.seo_keywords,
    cp.featured_image_id,
    cp.featured_image_url,
    cp.status,
    cp.published_at,
    cp.created_by,
    cp.updated_by,
    cp.created_at,
    cp.updated_at
  FROM content_pages cp
`;

export const websitesRepository = {
  async findAll(
    tenantId: string,
    filters: WebsitePageFilters = {}
  ) {
    const search = filters.search?.trim() ?? "";
    const status = filters.status ?? "all";
    const limit = Math.min(Math.max(filters.limit ?? 20, 1), 100);
    const offset = Math.max(filters.offset ?? 0, 0);

    const where = `
      WHERE cp.tenant_id = $1
        AND (
          $2 = ''
          OR cp.title ILIKE '%' || $2 || '%'
          OR cp.slug ILIKE '%' || $2 || '%'
          OR COALESCE(cp.excerpt, '') ILIKE '%' || $2 || '%'
        )
        AND ($3 = 'all' OR cp.status = $3)
    `;

    const [pagesResult, countResult, statsResult] = await Promise.all([
      pool.query<WebsitePageRecord>(
        `${PAGE_SELECT}
         ${where}
         ORDER BY cp.updated_at DESC, cp.created_at DESC
         LIMIT $4 OFFSET $5`,
        [tenantId, search, status, limit, offset]
      ),

      pool.query<{ total: string }>(
        `SELECT COUNT(*) AS total
         FROM content_pages cp
         ${where}`,
        [tenantId, search, status]
      ),

      pool.query<{
        total_pages: number;
        draft_pages: number;
        scheduled_pages: number;
        published_pages: number;
        archived_pages: number;
      }>(
        `SELECT
           COUNT(*)::int AS total_pages,
           COUNT(*) FILTER (WHERE status = 'draft')::int AS draft_pages,
           COUNT(*) FILTER (WHERE status = 'scheduled')::int AS scheduled_pages,
           COUNT(*) FILTER (WHERE status = 'published')::int AS published_pages,
           COUNT(*) FILTER (WHERE status = 'archived')::int AS archived_pages
         FROM content_pages
         WHERE tenant_id = $1`,
        [tenantId]
      ),
    ]);

    return {
      pages: pagesResult.rows,
      total: Number(countResult.rows[0]?.total ?? 0),
      stats: statsResult.rows[0],
      pagination: {
        limit,
        offset,
        total: Number(countResult.rows[0]?.total ?? 0),
      },
    };
  },

  async findById(tenantId: string, id: string) {
    const result = await pool.query<WebsitePageRecord>(
      `${PAGE_SELECT}
       WHERE cp.tenant_id = $1
         AND cp.id = $2
       LIMIT 1`,
      [tenantId, id]
    );

    return result.rows[0] ?? null;
  },

  async findBySlug(tenantId: string, slug: string) {
    const result = await pool.query<WebsitePageRecord>(
      `${PAGE_SELECT}
       WHERE cp.tenant_id = $1
         AND LOWER(cp.slug) = LOWER($2)
       LIMIT 1`,
      [tenantId, slug]
    );

    return result.rows[0] ?? null;
  },

  async findMediaById(tenantId: string, mediaId: string) {
    const result = await pool.query<{
      id: string;
      secure_url: string;
    }>(
      `SELECT id, secure_url
       FROM media_assets
       WHERE tenant_id = $1
         AND id = $2
         AND resource_type = 'image'
       LIMIT 1`,
      [tenantId, mediaId]
    );

    return result.rows[0] ?? null;
  },

  async create(
    tenantId: string,
    userId: string | null,
    data: WebsitePageData
  ) {
    const result = await pool.query<{ id: string }>(
      `INSERT INTO content_pages (
         tenant_id,
         title,
         slug,
         excerpt,
         content,
         content_html,
         seo_title,
         seo_description,
         seo_keywords,
         featured_image_id,
         featured_image_url,
         status,
         created_by,
         updated_by,
         created_at,
         updated_at
       )
       VALUES (
         $1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9,
         $10, $11, 'draft', $12, $12, NOW(), NOW()
       )
       RETURNING id`,
      [
        tenantId,
        data.title,
        data.slug,
        data.excerpt ?? null,
        JSON.stringify(data.content ?? {}),
        data.contentHtml ?? null,
        data.seoTitle ?? null,
        data.seoDescription ?? null,
        data.seoKeywords ?? null,
        data.featuredImageId ?? null,
        data.featuredImageUrl ?? null,
        userId,
      ]
    );

    return result.rows[0]?.id ?? null;
  },

  async update(
    tenantId: string,
    userId: string | null,
    id: string,
    data: WebsitePageData
  ) {
    const result = await pool.query<{ id: string }>(
      `UPDATE content_pages
       SET title = $1,
           slug = $2,
           excerpt = $3,
           content = $4::jsonb,
           content_html = $5,
           seo_title = $6,
           seo_description = $7,
           seo_keywords = $8,
           featured_image_id = $9,
           featured_image_url = $10,
           updated_by = $11,
           updated_at = NOW()
       WHERE tenant_id = $12
         AND id = $13
         AND status <> 'published'
       RETURNING id`,
      [
        data.title,
        data.slug,
        data.excerpt ?? null,
        JSON.stringify(data.content ?? {}),
        data.contentHtml ?? null,
        data.seoTitle ?? null,
        data.seoDescription ?? null,
        data.seoKeywords ?? null,
        data.featuredImageId ?? null,
        data.featuredImageUrl ?? null,
        userId,
        tenantId,
        id,
      ]
    );

    return result.rows[0] ?? null;
  },

  async updateStatus(
    tenantId: string,
    id: string,
    status: WebsitePageStatus,
    userId: string | null
  ) {
    const result = await pool.query<{ id: string }>(
      `UPDATE content_pages
       SET status = $1,
           published_at = CASE
             WHEN $1 = 'published' THEN NOW()
             WHEN $1 = 'draft' THEN NULL
             ELSE published_at
           END,
           updated_by = $2,
           updated_at = NOW()
       WHERE tenant_id = $3
         AND id = $4
       RETURNING id`,
      [status, userId, tenantId, id]
    );

    return result.rows[0] ?? null;
  },

  async delete(tenantId: string, id: string) {
    const result = await pool.query<{ id: string }>(
      `DELETE FROM content_pages
       WHERE tenant_id = $1
         AND id = $2
         AND status IN ('draft', 'archived')
       RETURNING id`,
      [tenantId, id]
    );

    return result.rows[0] ?? null;
  },
};
