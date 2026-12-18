
import { pool } from "../../config/database.js";

export interface TenantRecord {
  id: string;
  name: string;
  slug: string;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export type TenantStatusFilter =
  | "all"
  | "active"
  | "inactive"
  | "suspended";

const TENANT_SELECT = `
  SELECT
    id,
    name,
    slug,
    status,
    created_at,
    updated_at
  FROM tenants
`;

export const tenantsRepository = {
  // GET: Retrieve tenants with search, filters and pagination
  async findAll(
    search: string,
    limit: number,
    offset: number,
    status: TenantStatusFilter = "all"
  ) {
    const whereClause = `
      WHERE (
        $1 = ''
        OR name ILIKE '%' || $1 || '%'
        OR slug ILIKE '%' || $1 || '%'
      )
      AND (
        $2::text = 'all'
        OR status = $2
      )
    `;

    const result = await pool.query<TenantRecord>(
      `${TENANT_SELECT}
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [search.trim(), status, limit, offset]
    );

    const count = await pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total
       FROM tenants
       ${whereClause}`,
      [search.trim(), status]
    );

    return {
      tenants: result.rows,
      total: Number(count.rows[0]?.total ?? 0),
    };
  },

  // GET: Retrieve tenant by ID
  async findById(id: string) {
    const result = await pool.query<TenantRecord>(
      `${TENANT_SELECT}
       WHERE id = $1
       LIMIT 1`,
      [id]
    );

    return result.rows[0] ?? null;
  },

  // GET: Find tenant by slug
  async findBySlug(slug: string) {
    const result = await pool.query<TenantRecord>(
      `${TENANT_SELECT}
       WHERE LOWER(slug) = LOWER($1)
       LIMIT 1`,
      [slug]
    );

    return result.rows[0] ?? null;
  },

  // POST: Create tenant
  async create(data: {
    name: string;
    slug: string;
  }) {
    const result = await pool.query<{ id: string }>(
      `INSERT INTO tenants (
         name,
         slug,
         status,
         created_at,
         updated_at
       )
       VALUES ($1, $2, 'active', NOW(), NOW())
       RETURNING id`,
      [data.name, data.slug]
    );

    return result.rows[0].id;
  },

  // PUT: Update tenant
  async update(
    id: string,
    data: {
      name: string;
      slug: string;
    }
  ): Promise<TenantRecord | null> {
    const result = await pool.query<TenantRecord>(
      `UPDATE tenants
       SET name = $1,
           slug = $2,
           updated_at = NOW()
       WHERE id = $3
       RETURNING
         id,
         name,
         slug,
         status,
         created_at,
         updated_at`,
      [data.name, data.slug, id]
    );

    return result.rows[0] ?? null;
  },

  // PATCH: Activate, deactivate or suspend tenant
  async setStatus(
    id: string,
    status: "active" | "inactive" | "suspended"
  ): Promise<TenantRecord | null> {
    const result = await pool.query<TenantRecord>(
      `UPDATE tenants
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING
         id,
         name,
         slug,
         status,
         created_at,
         updated_at`,
      [status, id]
    );

    return result.rows[0] ?? null;
  },
};
