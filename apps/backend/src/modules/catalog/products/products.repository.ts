
import { pool } from "../../../config/database.js";
import type {
  CreateProductInput,
  ProductListQuery,
  UpdateProductInput,
} from "./products.validator.js";

const PRODUCT_SELECT = `
  SELECT
    p.id,
    p.tenant_id,
    p.sku,
    p.name,
    p.description,
    p.brand,
    p.category_id,
    c.name AS category_name,
    p.barcode,
    p.base_price,
    p.selling_price,
    p.tax_rate,
    p.uom,
    p.image_url,
    p.track_serial,
    p.status,
    p.created_at,
    p.updated_at
  FROM products p
  LEFT JOIN categories c
    ON c.id = p.category_id
   AND c.tenant_id = p.tenant_id
`;

export const productsRepository = {
  async findAll(
    tenantId: string,
    query: ProductListQuery
  ) {
    const {
      search,
      status,
      categoryId,
      page,
      limit,
    } = query;

    const conditions: string[] = ["p.tenant_id = $1"];
    const values: unknown[] = [tenantId];

    if (status !== "all") {
      values.push(status);
      conditions.push(`p.status = $${values.length}`);
    }

    if (categoryId) {
      values.push(categoryId);
      conditions.push(`p.category_id = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      const index = values.length;

      conditions.push(`(
        p.sku ILIKE $${index}
        OR p.name ILIKE $${index}
        OR p.brand ILIKE $${index}
        OR p.barcode ILIKE $${index}
        OR c.name ILIKE $${index}
      )`);
    }

    const whereClause = conditions.join(" AND ");

    const countResult = await pool.query(
      `
        SELECT COUNT(*)::int AS total
        FROM products p
        LEFT JOIN categories c
          ON c.id = p.category_id
         AND c.tenant_id = p.tenant_id
        WHERE ${whereClause}
      `,
      values
    );

    const offset = (page - 1) * limit;

    const listValues = [...values, limit, offset];

    const result = await pool.query(
      `
        ${PRODUCT_SELECT}
        WHERE ${whereClause}
        ORDER BY p.created_at DESC
        LIMIT $${listValues.length - 1}
        OFFSET $${listValues.length}
      `,
      listValues
    );

    const statsResult = await pool.query(
      `
        SELECT
          COUNT(*)::int AS total_products,
          COUNT(*) FILTER (
            WHERE status = 'active'
          )::int AS active_products,
          COUNT(*) FILTER (
            WHERE status = 'inactive'
          )::int AS inactive_products,
          COUNT(*) FILTER (
            WHERE status = 'draft'
          )::int AS draft_products
        FROM products
        WHERE tenant_id = $1
      `,
      [tenantId]
    );

    return {
      products: result.rows,
      total: countResult.rows[0].total,
      stats: statsResult.rows[0],
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(
          countResult.rows[0].total / limit
        ),
      },
    };
  },

  async findById(
    tenantId: string,
    productId: string
  ) {
    const result = await pool.query(
      `
        ${PRODUCT_SELECT}
        WHERE p.tenant_id = $1
          AND p.id = $2
        LIMIT 1
      `,
      [tenantId, productId]
    );

    return result.rows[0] ?? null;
  },

  async findBySku(
    tenantId: string,
    sku: string,
    excludeProductId?: string
  ) {
    const values: unknown[] = [tenantId, sku];

    let sql = `
      SELECT id, sku
      FROM products
      WHERE tenant_id = $1
        AND LOWER(sku) = LOWER($2)
    `;

    if (excludeProductId) {
      values.push(excludeProductId);
      sql += ` AND id <> $3`;
    }

    sql += " LIMIT 1";

    const result = await pool.query(sql, values);

    return result.rows[0] ?? null;
  },

  async categoryExists(
    tenantId: string,
    categoryId: string
  ) {
    const result = await pool.query(
      `
        SELECT id
        FROM categories
        WHERE tenant_id = $1
          AND id = $2
        LIMIT 1
      `,
      [tenantId, categoryId]
    );

    return result.rowCount !== 0;
  },

  async create(
    tenantId: string,
    data: CreateProductInput
  ) {
    const result = await pool.query(
      `
        INSERT INTO products (
          tenant_id,
          sku,
          name,
          description,
          brand,
          category_id,
          barcode,
          base_price,
          selling_price,
          tax_rate,
          uom,
          image_url,
          track_serial,
          status
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13, $14
        )
        RETURNING id
      `,
      [
        tenantId,
        data.sku,
        data.name,
        data.description || null,
        data.brand || null,
        data.categoryId || null,
        data.barcode || null,
        data.basePrice,
        data.sellingPrice,
        data.taxRate,
        data.uom || "PCS",
        data.imageUrl || null,
        data.trackSerial,
        data.status,
      ]
    );

    return this.findById(tenantId, result.rows[0].id);
  },

  async update(
    tenantId: string,
    productId: string,
    data: UpdateProductInput
  ) {
    const result = await pool.query(
      `
        UPDATE products
        SET
          sku = $3,
          name = $4,
          description = $5,
          brand = $6,
          category_id = $7,
          barcode = $8,
          base_price = $9,
          selling_price = $10,
          tax_rate = $11,
          uom = $12,
          image_url = $13,
          track_serial = $14,
          status = $15,
          updated_at = NOW()
        WHERE tenant_id = $1
          AND id = $2
        RETURNING id
      `,
      [
        tenantId,
        productId,
        data.sku,
        data.name,
        data.description || null,
        data.brand || null,
        data.categoryId || null,
        data.barcode || null,
        data.basePrice,
        data.sellingPrice,
        data.taxRate,
        data.uom || "PCS",
        data.imageUrl || null,
        data.trackSerial,
        data.status,
      ]
    );

    if (!result.rowCount) return null;

    return this.findById(tenantId, productId);
  },

  async updateStatus(
    tenantId: string,
    productId: string,
    status: "active" | "inactive" | "draft"
  ) {
    const result = await pool.query(
      `
        UPDATE products
        SET
          status = $3,
          updated_at = NOW()
        WHERE tenant_id = $1
          AND id = $2
        RETURNING id
      `,
      [tenantId, productId, status]
    );

    if (!result.rowCount) return null;

    return this.findById(tenantId, productId);
  },

  async delete(
    tenantId: string,
    productId: string
  ) {
    const result = await pool.query(
      `
        DELETE FROM products
        WHERE tenant_id = $1
          AND id = $2
        RETURNING id
      `,
      [tenantId, productId]
    );

    return result.rowCount !== 0;
  },
};

