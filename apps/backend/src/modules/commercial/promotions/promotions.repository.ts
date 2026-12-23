
import type { PoolClient } from "pg";
import { pool } from "../../../config/database.js";

export interface PromotionListFilters {
  tenantId: string;
  search?: string;
  status?: string;
  promotionType?: string;
  limit: number;
  offset: number;
}

export interface PromotionInput {
  tenantId: string;
  name: string;
  description?: string | null;
  promotionType: string;
  discountValue?: number | null;
  maxDiscount?: number | null;
  minOrderValue: number;
  buyQuantity?: number | null;
  getQuantity?: number | null;
  usageLimit?: number | null;
  perCustomerLimit?: number | null;
  startDate: string;
  endDate: string;
  status: string;
  priority: number;
  isStackable: boolean;
  productIds: string[];
}

export const promotionsRepository = {
  // --------------------------------------------------
  // PRODUCT LOOKUP - TENANT ISOLATED
  // --------------------------------------------------

  async getProducts(
    tenantId: string,
    search?: string,
    limit = 100
  ) {
    const values: unknown[] = [tenantId];
    let searchCondition = "";

    if (search?.trim()) {
      values.push(`%${search.trim()}%`);
      searchCondition = `
        AND (
          sku ILIKE $2
          OR name ILIKE $2
        )
      `;
    }

    values.push(Math.min(Math.max(limit, 1), 200));

    const result = await pool.query(
      `SELECT
         id,
         sku,
         name,
         category_id AS "categoryId",
         selling_price AS "sellingPrice"
       FROM products
       WHERE tenant_id = $1
       ${searchCondition}
       ORDER BY name ASC
       LIMIT $${values.length}`,
      values
    );

    return result.rows;
  },

  async getProductsByIds(
    client: PoolClient,
    tenantId: string,
    productIds: string[]
  ) {
    if (!productIds.length) return [];

    const result = await client.query(
      `SELECT id, sku, name
       FROM products
       WHERE tenant_id = $1
         AND id = ANY($2::uuid[])`,
      [tenantId, productIds]
    );

    return result.rows;
  },

  // --------------------------------------------------
  // PROMOTION LIST
  // --------------------------------------------------

  async getPromotionList(filters: PromotionListFilters) {
    const conditions = ["p.tenant_id = $1"];
    const values: unknown[] = [filters.tenantId];

    if (filters.search?.trim()) {
      values.push(`%${filters.search.trim()}%`);
      conditions.push(
        `(p.promotion_code ILIKE $${values.length}
          OR p.name ILIKE $${values.length}
          OR p.description ILIKE $${values.length})`
      );
    }

    if (filters.status && filters.status !== "All") {
      values.push(filters.status);
      conditions.push(`p.status = $${values.length}`);
    }

    if (filters.promotionType && filters.promotionType !== "All") {
      values.push(filters.promotionType);
      conditions.push(`p.promotion_type = $${values.length}`);
    }

    const where = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM promotions p
       WHERE ${where}`,
      values
    );

    const total = countResult.rows[0]?.total ?? 0;

    const listValues = [
      ...values,
      filters.limit,
      filters.offset,
    ];

    const result = await pool.query(
      `SELECT
         p.id,
         p.promotion_code AS "promotionCode",
         p.name,
         p.description,
         p.promotion_type AS "promotionType",
         p.discount_value AS "discountValue",
         p.max_discount AS "maxDiscount",
         p.min_order_value AS "minOrderValue",
         p.buy_quantity AS "buyQuantity",
         p.get_quantity AS "getQuantity",
         p.usage_limit AS "usageLimit",
         p.per_customer_limit AS "perCustomerLimit",
         p.start_date AS "startDate",
         p.end_date AS "endDate",
         p.status,
         p.priority,
         p.is_stackable AS "isStackable",
         p.created_at AS "createdAt",
         p.updated_at AS "updatedAt",

         COALESCE(
           (
             SELECT COUNT(*)::int
             FROM promotion_products pp
             WHERE pp.promotion_id = p.id
               AND pp.tenant_id = p.tenant_id
           ),
           0
         ) AS "productCount",

         COALESCE(
           (
             SELECT COUNT(*)::int
             FROM promotion_usage pu
             WHERE pu.promotion_id = p.id
               AND pu.tenant_id = p.tenant_id
           ),
           0
         ) AS "usageCount"

       FROM promotions p
       WHERE ${where}
       ORDER BY p.priority DESC, p.created_at DESC
       LIMIT $${listValues.length - 1}
       OFFSET $${listValues.length}`,
      listValues
    );

    return {
      rows: result.rows,
      total,
    };
  },

  // --------------------------------------------------
  // PROMOTION DETAILS
  // --------------------------------------------------

  async getPromotionById(
    tenantId: string,
    promotionId: string
  ) {
    const result = await pool.query(
      `SELECT
         p.id,
         p.promotion_code AS "promotionCode",
         p.name,
         p.description,
         p.promotion_type AS "promotionType",
         p.discount_value AS "discountValue",
         p.max_discount AS "maxDiscount",
         p.min_order_value AS "minOrderValue",
         p.buy_quantity AS "buyQuantity",
         p.get_quantity AS "getQuantity",
         p.usage_limit AS "usageLimit",
         p.per_customer_limit AS "perCustomerLimit",
         p.start_date AS "startDate",
         p.end_date AS "endDate",
         p.status,
         p.priority,
         p.is_stackable AS "isStackable",
         p.created_at AS "createdAt",
         p.updated_at AS "updatedAt",

         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'id', pr.id,
                 'sku', pr.sku,
                 'name', pr.name
               )
               ORDER BY pr.name
             )
             FROM promotion_products pp
             INNER JOIN products pr
               ON pr.id = pp.product_id
              AND pr.tenant_id = pp.tenant_id
             WHERE pp.promotion_id = p.id
               AND pp.tenant_id = p.tenant_id
           ),
           '[]'::json
         ) AS products,

         (
           SELECT COUNT(*)::int
           FROM promotion_usage pu
           WHERE pu.promotion_id = p.id
             AND pu.tenant_id = p.tenant_id
         ) AS "usageCount"

       FROM promotions p
       WHERE p.id = $1
         AND p.tenant_id = $2
       LIMIT 1`,
      [promotionId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // CREATE PROMOTION
  // --------------------------------------------------

  async createPromotion(
    client: PoolClient,
    input: PromotionInput
  ) {
    const codeResult = await client.query(
      `SELECT 'PROMO-' || UPPER(
         SUBSTRING(
           REPLACE(gen_random_uuid()::text, '-', '')
           FROM 1 FOR 10
         )
       ) AS code`
    );

    const promotionCode = codeResult.rows[0].code;

    const result = await client.query(
      `INSERT INTO promotions (
         tenant_id,
         promotion_code,
         name,
         description,
         promotion_type,
         discount_value,
         max_discount,
         min_order_value,
         buy_quantity,
         get_quantity,
         usage_limit,
         per_customer_limit,
         start_date,
         end_date,
         status,
         priority,
         is_stackable
       )
       VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,
         $10,$11,$12,$13,$14,$15,$16,$17
       )
       RETURNING *`,
      [
        input.tenantId,
        promotionCode,
        input.name,
        input.description ?? null,
        input.promotionType,
        input.discountValue ?? null,
        input.maxDiscount ?? null,
        input.minOrderValue,
        input.buyQuantity ?? null,
        input.getQuantity ?? null,
        input.usageLimit ?? null,
        input.perCustomerLimit ?? null,
        input.startDate,
        input.endDate,
        input.status,
        input.priority,
        input.isStackable,
      ]
    );

    return result.rows[0];
  },

  // --------------------------------------------------
  // UPDATE PROMOTION
  // --------------------------------------------------

  async updatePromotion(
    client: PoolClient,
    promotionId: string,
    tenantId: string,
    input: PromotionInput
  ) {
    const result = await client.query(
      `UPDATE promotions
       SET
         name = $1,
         description = $2,
         promotion_type = $3,
         discount_value = $4,
         max_discount = $5,
         min_order_value = $6,
         buy_quantity = $7,
         get_quantity = $8,
         usage_limit = $9,
         per_customer_limit = $10,
         start_date = $11,
         end_date = $12,
         status = $13,
         priority = $14,
         is_stackable = $15,
         updated_at = NOW()
       WHERE id = $16
         AND tenant_id = $17
       RETURNING *`,
      [
        input.name,
        input.description ?? null,
        input.promotionType,
        input.discountValue ?? null,
        input.maxDiscount ?? null,
        input.minOrderValue,
        input.buyQuantity ?? null,
        input.getQuantity ?? null,
        input.usageLimit ?? null,
        input.perCustomerLimit ?? null,
        input.startDate,
        input.endDate,
        input.status,
        input.priority,
        input.isStackable,
        promotionId,
        tenantId,
      ]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // PROMOTION PRODUCTS
  // --------------------------------------------------

  async replacePromotionProducts(
    client: PoolClient,
    tenantId: string,
    promotionId: string,
    productIds: string[]
  ) {
    await client.query(
      `DELETE FROM promotion_products
       WHERE promotion_id = $1
         AND tenant_id = $2`,
      [promotionId, tenantId]
    );

    for (const productId of [...new Set(productIds)]) {
      await client.query(
        `INSERT INTO promotion_products (
           tenant_id,
           promotion_id,
           product_id
         )
         VALUES ($1,$2,$3)`,
        [tenantId, promotionId, productId]
      );
    }
  },

  // --------------------------------------------------
  // LOCK PROMOTION FOR TRANSACTION
  // --------------------------------------------------

  async findPromotionForUpdate(
    client: PoolClient,
    promotionId: string,
    tenantId: string
  ) {
    const result = await client.query(
      `SELECT id, status
       FROM promotions
       WHERE id = $1
         AND tenant_id = $2
       FOR UPDATE`,
      [promotionId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // UPDATE STATUS
  // --------------------------------------------------

  async updatePromotionStatus(
    tenantId: string,
    promotionId: string,
    status: string
  ) {
    const result = await pool.query(
      `UPDATE promotions
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
         AND tenant_id = $3
       RETURNING *`,
      [status, promotionId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // USAGE COUNT
  // --------------------------------------------------

  async getPromotionUsageCount(
    tenantId: string,
    promotionId: string
  ) {
    const result = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM promotion_usage
       WHERE tenant_id = $1
         AND promotion_id = $2`,
      [tenantId, promotionId]
    );

    return result.rows[0]?.total ?? 0;
  },

  // --------------------------------------------------
  // DELETE PROMOTION
  // --------------------------------------------------

  async deletePromotion(
    tenantId: string,
    promotionId: string
  ) {
    const result = await pool.query(
      `DELETE FROM promotions
       WHERE id = $1
         AND tenant_id = $2
       RETURNING id`,
      [promotionId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // DASHBOARD STATISTICS
  // --------------------------------------------------

  async getPromotionStats(tenantId: string) {
    const result = await pool.query(
      `SELECT
         COUNT(*)::int AS "totalPromotions",

         COUNT(*) FILTER (
           WHERE status = 'Active'
         )::int AS "activePromotions",

         COUNT(*) FILTER (
           WHERE status = 'Draft'
         )::int AS "draftPromotions",

         COUNT(*) FILTER (
           WHERE status = 'Scheduled'
         )::int AS "scheduledPromotions",

         COUNT(*) FILTER (
           WHERE status = 'Expired'
         )::int AS "expiredPromotions",

         COUNT(*) FILTER (
           WHERE status = 'Paused'
         )::int AS "pausedPromotions"

       FROM promotions
       WHERE tenant_id = $1`,
      [tenantId]
    );

    const usageResult = await pool.query(
      `SELECT
         COUNT(*)::int AS "totalRedemptions",
         COALESCE(SUM(discount_amount), 0)::numeric
           AS "totalDiscountGiven"
       FROM promotion_usage
       WHERE tenant_id = $1`,
      [tenantId]
    );

    return {
      ...(result.rows[0] ?? {}),
      ...(usageResult.rows[0] ?? {}),
    };
  },

  // --------------------------------------------------
  // DATABASE CLIENT
  // --------------------------------------------------

  getClient() {
    return pool.connect();
  },
};
