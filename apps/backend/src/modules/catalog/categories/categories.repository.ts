
import { pool } from "../../../config/database.js";

export interface CategoryRecord {
  id: string;
  tenant_id: string;
  category_code: string | null;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
  parent_name: string | null;
  image_url: string | null;
  sort_order: number;
  status: string;
  product_count: number;
  created_at: Date;
  updated_at: Date;
}

const CATEGORY_SELECT = `
  SELECT
    c.id,
    c.tenant_id,
    c.category_code,
    c.name,
    c.slug,
    c.description,
    c.parent_id,
    parent.name AS parent_name,
    c.image_url,
    c.sort_order,
    c.status,
    COUNT(p.id)::int AS product_count,
    c.created_at,
    c.updated_at
  FROM categories c
  LEFT JOIN categories parent
    ON parent.id = c.parent_id
   AND parent.tenant_id = c.tenant_id
  LEFT JOIN products p
    ON p.category_id = c.id
   AND p.tenant_id = c.tenant_id
`;

export const categoriesRepository = {
  async findAll(
    tenantId: string,
    search: string,
    status: string,
    limit: number,
    offset: number
  ) {
    const where = `
      WHERE c.tenant_id = $1
        AND (
          $2 = ''
          OR c.name ILIKE '%' || $2 || '%'
          OR c.category_code ILIKE '%' || $2 || '%'
          OR c.description ILIKE '%' || $2 || '%'
        )
        AND ($3 = 'all' OR c.status = $3)
    `;

    const result = await pool.query<CategoryRecord>(
      `${CATEGORY_SELECT}
       ${where}
       GROUP BY c.id, parent.name
       ORDER BY c.sort_order ASC, c.created_at DESC
       LIMIT $4 OFFSET $5`,
      [tenantId, search, status, limit, offset]
    );

    const count = await pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total
       FROM categories c
       ${where}`,
      [tenantId, search, status]
    );

    const stats = await pool.query<{
      total_categories: number;
      active_categories: number;
      inactive_categories: number;
      total_products: number;
      unused_categories: number;
    }>(
      `SELECT
         COUNT(*)::int AS total_categories,
         COUNT(*) FILTER (WHERE c.status = 'active')::int AS active_categories,
         COUNT(*) FILTER (WHERE c.status = 'inactive')::int AS inactive_categories,
         COUNT(*) FILTER (WHERE COALESCE(pc.product_count, 0) > 0)::int AS categories_with_products,
         COALESCE(SUM(pc.product_count), 0)::int AS total_products,
         COUNT(*) FILTER (WHERE COALESCE(pc.product_count, 0) = 0)::int AS unused_categories
       FROM categories c
       LEFT JOIN (
         SELECT category_id, tenant_id, COUNT(*)::int AS product_count
         FROM products
         GROUP BY category_id, tenant_id
       ) pc
         ON pc.category_id = c.id
        AND pc.tenant_id = c.tenant_id
       WHERE c.tenant_id = $1`,
      [tenantId]
    );

    return {
      categories: result.rows,
      total: Number(count.rows[0]?.total ?? 0),
      stats: stats.rows[0],
    };
  },

  async findById(tenantId: string, id: string) {
    const result = await pool.query<CategoryRecord>(
      `${CATEGORY_SELECT}
       WHERE c.tenant_id = $1
         AND c.id = $2
       GROUP BY c.id, parent.name
       LIMIT 1`,
      [tenantId, id]
    );

    return result.rows[0] ?? null;
  },

  async findByName(tenantId: string, name: string, excludeId?: string) {
    const result = await pool.query<{ id: string }>(
      `SELECT id
       FROM categories
       WHERE tenant_id = $1
         AND LOWER(name) = LOWER($2)
         AND ($3::uuid IS NULL OR id <> $3::uuid)
       LIMIT 1`,
      [tenantId, name, excludeId ?? null]
    );

    return result.rows[0] ?? null;
  },

  async findByCode(tenantId: string, code: string, excludeId?: string) {
    const result = await pool.query<{ id: string }>(
      `SELECT id
       FROM categories
       WHERE tenant_id = $1
         AND LOWER(category_code) = LOWER($2)
         AND ($3::uuid IS NULL OR id <> $3::uuid)
       LIMIT 1`,
      [tenantId, code, excludeId ?? null]
    );

    return result.rows[0] ?? null;
  },

  async findParent(tenantId: string, parentId: string) {
    const result = await pool.query<{
      id: string;
      status: string;
    }>(
      `SELECT id, status
       FROM categories
       WHERE tenant_id = $1 AND id = $2
       LIMIT 1`,
      [tenantId, parentId]
    );

    return result.rows[0] ?? null;
  },

  async create(
    tenantId: string,
    data: {
      code: string;
      name: string;
      slug: string;
      description: string;
      parentId: string | null;
      status: string;
    }
  ) {
    const result = await pool.query<{ id: string }>(
      `INSERT INTO categories (
         tenant_id,
         category_code,
         name,
         slug,
         description,
         parent_id,
         status,
         created_at,
         updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
       RETURNING id`,
      [
        tenantId,
        data.code,
        data.name,
        data.slug,
        data.description || null,
        data.parentId,
        data.status,
      ]
    );

    return result.rows[0].id;
  },

  async update(
    tenantId: string,
    id: string,
    data: {
      code: string;
      name: string;
      slug: string;
      description: string;
      parentId: string | null;
      status: string;
    }
  ) {
    const result = await pool.query<{ id: string }>(
      `UPDATE categories
       SET category_code = $1,
           name = $2,
           slug = $3,
           description = $4,
           parent_id = $5,
           status = $6,
           updated_at = NOW()
       WHERE tenant_id = $7
         AND id = $8
       RETURNING id`,
      [
        data.code,
        data.name,
        data.slug,
        data.description || null,
        data.parentId,
        data.status,
        tenantId,
        id,
      ]
    );

    return result.rows[0] ?? null;
  },

  async setStatus(
    tenantId: string,
    id: string,
    status: string
  ) {
    const result = await pool.query<{ id: string }>(
      `UPDATE categories
       SET status = $1,
           updated_at = NOW()
       WHERE tenant_id = $2
         AND id = $3
       RETURNING id`,
      [status, tenantId, id]
    );

    return result.rows[0] ?? null;
  },
};
