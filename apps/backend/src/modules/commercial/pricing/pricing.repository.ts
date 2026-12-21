
import type { PoolClient } from "pg";
import { pool } from "../../../config/database.js";

export interface PricingListFilters {
  tenantId: string;
  search?: string;
  status?: string;
  limit: number;
  offset: number;
}

export interface PricingRecordInput {
  tenantId: string;
  productId: string;
  mrp: number;
  sellingPrice: number;
  taxRate: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  status: string;
}

export interface PricingSlabInput {
  minQty: number;
  maxQty: number | null;
  price: number;
}

export const pricingRepository = {
  async getProductsBySkus(
    tenantId: string,
    skus: string[]
  ) {
    const result = await pool.query(
      `SELECT id, sku, name
       FROM products
       WHERE tenant_id = $1
         AND sku = ANY($2::varchar[])`,
      [tenantId, skus]
    );

    return result.rows;
  },

  async verifyProduct(
    client: PoolClient,
    tenantId: string,
    productId: string
  ) {
    const result = await client.query(
      `SELECT id, sku, name
       FROM products
       WHERE id = $1
         AND tenant_id = $2
       LIMIT 1`,
      [productId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  async getPricingList(filters: PricingListFilters) {
    const conditions = ["pr.tenant_id = $1"];
    const values: unknown[] = [filters.tenantId];

    if (filters.search) {
      values.push(`%${filters.search}%`);
      conditions.push(
        `(pr.pricing_code ILIKE $${values.length}
          OR p.sku ILIKE $${values.length}
          OR p.name ILIKE $${values.length})`
      );
    }

    if (filters.status && filters.status !== "All") {
      values.push(filters.status);
      conditions.push(`pr.status = $${values.length}`);
    }

    const where = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM pricing_records pr
       INNER JOIN products p
         ON p.id = pr.product_id
        AND p.tenant_id = pr.tenant_id
       WHERE ${where}`,
      values
    );

    const total = countResult.rows[0]?.total ?? 0;

    const listValues = [...values, filters.limit, filters.offset];

    const result = await pool.query(
      `SELECT
         pr.id,
         pr.pricing_code,
         pr.product_id,
         p.sku,
         p.name AS product,
         p.category_id,
         c.name AS category,
         pr.mrp,
         pr.selling_price AS "sellingPrice",
         pr.tax_rate AS "taxRate",
         pr.effective_from AS "effectiveFrom",
         pr.effective_to AS "effectiveTo",
         pr.status,
         pr.created_at AS "createdAt",
         pr.updated_at AS "updatedAt",
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'id', qs.id,
                 'minQty', qs.min_qty,
                 'maxQty', qs.max_qty,
                 'price', qs.unit_price
               )
               ORDER BY qs.min_qty
             )
             FROM pricing_quantity_slabs qs
             WHERE qs.pricing_id = pr.id
           ),
           '[]'::json
         ) AS slabs
       FROM pricing_records pr
       INNER JOIN products p
         ON p.id = pr.product_id
        AND p.tenant_id = pr.tenant_id
       LEFT JOIN categories c
         ON c.id = p.category_id
        AND c.tenant_id = pr.tenant_id
       WHERE ${where}
       ORDER BY pr.created_at DESC
       LIMIT $${listValues.length - 1}
       OFFSET $${listValues.length}`,
      listValues
    );

    return { rows: result.rows, total };
  },

  async getPricingById(tenantId: string, pricingId: string) {
    const result = await pool.query(
      `SELECT
         pr.id,
         pr.pricing_code,
         pr.product_id,
         p.sku,
         p.name AS product,
         p.category_id,
         c.name AS category,
         pr.mrp,
         pr.selling_price AS "sellingPrice",
         pr.tax_rate AS "taxRate",
         pr.effective_from AS "effectiveFrom",
         pr.effective_to AS "effectiveTo",
         pr.status,
         pr.created_at AS "createdAt",
         pr.updated_at AS "updatedAt",
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'id', qs.id,
                 'minQty', qs.min_qty,
                 'maxQty', qs.max_qty,
                 'price', qs.unit_price
               )
               ORDER BY qs.min_qty
             )
             FROM pricing_quantity_slabs qs
             WHERE qs.pricing_id = pr.id
           ),
           '[]'::json
         ) AS slabs
       FROM pricing_records pr
       INNER JOIN products p
         ON p.id = pr.product_id
        AND p.tenant_id = pr.tenant_id
       LEFT JOIN categories c
         ON c.id = p.category_id
        AND c.tenant_id = pr.tenant_id
       WHERE pr.id = $1
         AND pr.tenant_id = $2
       LIMIT 1`,
      [pricingId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  async createPricing(
    client: PoolClient,
    input: PricingRecordInput
  ) {
    const codeResult = await client.query(
      `SELECT 'PR-' || UPPER(
         SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 10)
       ) AS code`
    );

    const pricingCode = codeResult.rows[0].code;

    const result = await client.query(
      `INSERT INTO pricing_records (
         tenant_id,
         pricing_code,
         product_id,
         mrp,
         selling_price,
         tax_rate,
         effective_from,
         effective_to,
         status
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        input.tenantId,
        pricingCode,
        input.productId,
        input.mrp,
        input.sellingPrice,
        input.taxRate,
        input.effectiveFrom,
        input.effectiveTo,
        input.status,
      ]
    );

    return result.rows[0];
  },

  async updatePricing(
    client: PoolClient,
    pricingId: string,
    tenantId: string,
    input: PricingRecordInput
  ) {
    const result = await client.query(
      `UPDATE pricing_records
       SET product_id = $1,
           mrp = $2,
           selling_price = $3,
           tax_rate = $4,
           effective_from = $5,
           effective_to = $6,
           status = $7,
           updated_at = NOW()
       WHERE id = $8
         AND tenant_id = $9
       RETURNING *`,
      [
        input.productId,
        input.mrp,
        input.sellingPrice,
        input.taxRate,
        input.effectiveFrom,
        input.effectiveTo,
        input.status,
        pricingId,
        tenantId,
      ]
    );

    return result.rows[0] ?? null;
  },

  async findPricingForUpdate(
    client: PoolClient,
    pricingId: string,
    tenantId: string
  ) {
    const result = await client.query(
      `SELECT id
       FROM pricing_records
       WHERE id = $1
         AND tenant_id = $2
       FOR UPDATE`,
      [pricingId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  async insertSlabs(
    client: PoolClient,
    pricingId: string,
    slabs: PricingSlabInput[]
  ) {
    for (const slab of slabs) {
      await client.query(
        `INSERT INTO pricing_quantity_slabs
           (pricing_id, min_qty, max_qty, unit_price)
         VALUES ($1,$2,$3,$4)`,
        [pricingId, slab.minQty, slab.maxQty, slab.price]
      );
    }
  },

  async deleteSlabs(client: PoolClient, pricingId: string) {
    await client.query(
      `DELETE FROM pricing_quantity_slabs
       WHERE pricing_id = $1`,
      [pricingId]
    );
  },

  async updatePricingStatus(
    tenantId: string,
    pricingId: string,
    status: string
  ) {
    const result = await pool.query(
      `UPDATE pricing_records
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
         AND tenant_id = $3
       RETURNING *`,
      [status, pricingId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  async deletePricing(
    tenantId: string,
    pricingId: string
  ) {
    const result = await pool.query(
      `DELETE FROM pricing_records
       WHERE id = $1
         AND tenant_id = $2
       RETURNING id`,
      [pricingId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  getClient() {
    return pool.connect();
  },
};
