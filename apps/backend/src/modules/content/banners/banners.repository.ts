
import { pool } from "../../../config/database.js";

export type BannerStatus =
  | "draft"
  | "scheduled"
  | "published"
  | "unpublished"
  | "archived";

export type BannerPlacement =
  | "home_hero"
  | "home_carousel"
  | "promotional_strip";

export interface BannerFilters {
  search?: string;
  placement?: BannerPlacement;
  status?: BannerStatus;
  page?: number;
  limit?: number;
}

export interface CreateBannerData {
  title: string;
  description?: string | null;
  desktopMediaId?: string | null;
  mobileMediaId?: string | null;
  desktopImageUrl?: string | null;
  mobileImageUrl?: string | null;
  altText?: string | null;
  placement: BannerPlacement;
  targetUrl?: string | null;
  ctaLabel?: string | null;
  sortOrder?: number;
  startAt?: string | null;
  endAt?: string | null;
}

export interface UpdateBannerData extends Partial<CreateBannerData> {}

const BANNER_COLUMNS = `
  id,
  tenant_id AS "tenantId",
  title,
  description,
  desktop_media_id AS "desktopMediaId",
  mobile_media_id AS "mobileMediaId",
  desktop_image_url AS "desktopImageUrl",
  mobile_image_url AS "mobileImageUrl",
  alt_text AS "altText",
  placement,
  target_url AS "targetUrl",
  cta_label AS "ctaLabel",
  sort_order AS "sortOrder",
  start_at AS "startAt",
  end_at AS "endAt",
  status,
  published_at AS "publishedAt",
  created_by AS "createdBy",
  updated_by AS "updatedBy",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

export const bannersRepository = {
  async list(tenantId: string, filters: BannerFilters) {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
    const offset = (page - 1) * limit;

    const values: unknown[] = [tenantId];
    const conditions = ["tenant_id = $1"];

    if (filters.search?.trim()) {
      values.push(`%${filters.search.trim()}%`);
      conditions.push(`(title ILIKE $${values.length} OR description ILIKE $${values.length})`);
    }

    if (filters.placement) {
      values.push(filters.placement);
      conditions.push(`placement = $${values.length}`);
    }

    if (filters.status) {
      values.push(filters.status);
      conditions.push(`status = $${values.length}`);
    }

    const where = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM banners WHERE ${where}`,
      values
    );

    const dataValues = [...values, limit, offset];

    const dataResult = await pool.query(
      `SELECT ${BANNER_COLUMNS}
       FROM banners
       WHERE ${where}
       ORDER BY sort_order ASC, created_at DESC
       LIMIT $${dataValues.length - 1}
       OFFSET $${dataValues.length}`,
      dataValues
    );

    return {
      items: dataResult.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total as number,
        totalPages: Math.ceil(countResult.rows[0].total / limit),
      },
    };
  },

  async findById(tenantId: string, id: string) {
    const result = await pool.query(
      `SELECT ${BANNER_COLUMNS}
       FROM banners
       WHERE tenant_id = $1 AND id = $2
       LIMIT 1`,
      [tenantId, id]
    );

    return result.rows[0] ?? null;
  },

  async create(
    tenantId: string,
    userId: string,
    data: CreateBannerData
  ) {
    const result = await pool.query(
      `INSERT INTO banners (
        tenant_id, title, description,
        desktop_media_id, mobile_media_id,
        desktop_image_url, mobile_image_url,
        alt_text, placement, target_url, cta_label,
        sort_order, start_at, end_at,
        status, created_by, updated_by
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12, $13, $14,
        'draft', $15, $15
      )
      RETURNING ${BANNER_COLUMNS}`,
      [
        tenantId,
        data.title,
        data.description ?? null,
        data.desktopMediaId ?? null,
        data.mobileMediaId ?? null,
        data.desktopImageUrl ?? null,
        data.mobileImageUrl ?? null,
        data.altText ?? null,
        data.placement,
        data.targetUrl ?? null,
        data.ctaLabel ?? null,
        data.sortOrder ?? 0,
        data.startAt ?? null,
        data.endAt ?? null,
        userId,
      ]
    );

    return result.rows[0];
  },

  async update(
    tenantId: string,
    userId: string,
    id: string,
    data: UpdateBannerData
  ) {
    const columnMap: Record<string, string> = {
      title: "title",
      description: "description",
      desktopMediaId: "desktop_media_id",
      mobileMediaId: "mobile_media_id",
      desktopImageUrl: "desktop_image_url",
      mobileImageUrl: "mobile_image_url",
      altText: "alt_text",
      placement: "placement",
      targetUrl: "target_url",
      ctaLabel: "cta_label",
      sortOrder: "sort_order",
      startAt: "start_at",
      endAt: "end_at",
    };

    const values: unknown[] = [tenantId, id];
    const assignments: string[] = [];

    for (const [key, column] of Object.entries(columnMap)) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        values.push(data[key as keyof UpdateBannerData]);
        assignments.push(`${column} = $${values.length}`);
      }
    }

    if (assignments.length === 0) {
      return this.findById(tenantId, id);
    }

    values.push(userId);
    assignments.push(`updated_by = $${values.length}`);
    assignments.push("updated_at = NOW()");

    const result = await pool.query(
      `UPDATE banners
       SET ${assignments.join(", ")}
       WHERE tenant_id = $1 AND id = $2
       RETURNING ${BANNER_COLUMNS}`,
      values
    );

    return result.rows[0] ?? null;
  },

  async delete(tenantId: string, id: string) {
    const result = await pool.query(
      `DELETE FROM banners
       WHERE tenant_id = $1
         AND id = $2
         AND status <> 'published'
       RETURNING id`,
      [tenantId, id]
    );

    return result.rowCount ?? 0;
  },
};
