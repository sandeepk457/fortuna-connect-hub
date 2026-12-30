
import type { PoolClient } from "pg";
import { pool } from "../../config/database.js";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export interface PublishingListFilters {
  tenantId: string;
  search?: string;
  status?: string;
  contentType?: string;
  limit: number;
  offset: number;
}

export interface PublishingRecordInput {
  tenantId: string;
  contentType: string;
  sourceId: string;
  title?: string | null;
  contentSnapshot: Record<string, unknown>;
  createdBy?: string | null;
}

export interface PublishingVersionInput {
  tenantId: string;
  publishingRecordId: string;
  contentSnapshot: Record<string, unknown>;
  createdBy?: string | null;
}

export interface PublishingHistoryInput {
  tenantId: string;
  publishingRecordId: string;
  publishingVersionId?: string | null;
  action: string;
  previousStatus?: string | null;
  newStatus?: string | null;
  remarks?: string | null;
  performedBy?: string | null;
  metadata?: Record<string, unknown>;
}


// --------------------------------------------------
// SOURCE SYNC HELPERS
// --------------------------------------------------

type SourceContentType =
  | "products"
  | "categories"
  | "pricing"
  | "promotions"
  | "banners"
  | "website_content";

type SourceSyncItem = {
  contentType: SourceContentType;
  sourceId: string;
  title: string;
  contentSnapshot: Record<string, unknown>;
};

function normalizeForComparison(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalizeForComparison);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, normalizeForComparison(child)])
    );
  }
  return value;
}

function snapshotsAreEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(normalizeForComparison(a)) ===
    JSON.stringify(normalizeForComparison(b));
}

// --------------------------------------------------
// REPOSITORY
// --------------------------------------------------

export const publishingRepository = {

  // --------------------------------------------------
  // PUBLISHING LIST
  // --------------------------------------------------

  async getPublishingList(filters: PublishingListFilters) {
    const conditions = ["p.tenant_id = $1"];
    const values: unknown[] = [filters.tenantId];

    if (filters.search?.trim()) {
      values.push(`%${filters.search.trim()}%`);
      conditions.push(
        `(p.title ILIKE $${values.length}
          OR p.content_type ILIKE $${values.length})`
      );
    }

    if (filters.status && filters.status !== "All") {
      values.push(filters.status);
      conditions.push(`p.status = $${values.length}`);
    }

    if (filters.contentType && filters.contentType !== "All") {
      values.push(filters.contentType);
      conditions.push(`p.content_type = $${values.length}`);
    }

    const where = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM publishing_records p
       WHERE ${where}`,
      values
    );

    const total = countResult.rows[0]?.total ?? 0;

    const listValues = [
      ...values,
      Math.min(Math.max(filters.limit || 10, 1), 200),
      Math.max(filters.offset || 0, 0),
    ];

    const result = await pool.query(
      `SELECT
         p.id,
         p.tenant_id AS "tenantId",
         p.content_type AS "contentType",
         p.source_id AS "sourceId",
         p.title,
         p.status,
         p.published_at AS "publishedAt",
         p.unpublished_at AS "unpublishedAt",
         p.created_by AS "createdBy",
         p.updated_by AS "updatedBy",
         p.created_at AS "createdAt",
         p.updated_at AS "updatedAt",

         v.id AS "latestVersionId",
         v.version_number AS "latestVersionNumber",
         v.status AS "latestVersionStatus",
         v.content_snapshot AS "contentSnapshot",

         s.scheduled_at AS "scheduledAt",
         s.status AS "scheduleStatus"

       FROM publishing_records p

       LEFT JOIN LATERAL (
         SELECT id, version_number, status, content_snapshot
         FROM publishing_versions
         WHERE publishing_record_id = p.id
           AND tenant_id = p.tenant_id
         ORDER BY version_number DESC
         LIMIT 1
       ) v ON TRUE

       LEFT JOIN LATERAL (
         SELECT scheduled_at, status
         FROM publishing_schedules
         WHERE publishing_record_id = p.id
           AND tenant_id = p.tenant_id
           AND status = 'scheduled'
         ORDER BY scheduled_at ASC
         LIMIT 1
       ) s ON TRUE

       WHERE ${where}

       ORDER BY p.updated_at DESC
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
  // PUBLISHING DETAILS
  // --------------------------------------------------

  async getPublishingById(
    tenantId: string,
    publishingRecordId: string
  ) {
    const result = await pool.query(
      `SELECT
         p.id,
         p.tenant_id AS "tenantId",
         p.content_type AS "contentType",
         p.source_id AS "sourceId",
         p.title,
         p.status,
         p.published_at AS "publishedAt",
         p.unpublished_at AS "unpublishedAt",
         p.created_by AS "createdBy",
         p.updated_by AS "updatedBy",
         p.created_at AS "createdAt",
         p.updated_at AS "updatedAt",

         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'id', v.id,
                 'versionNumber', v.version_number,
                 'contentSnapshot', v.content_snapshot,
                 'status', v.status,
                 'createdBy', v.created_by,
                 'publishedBy', v.published_by,
                 'publishedAt', v.published_at,
                 'createdAt', v.created_at
               )
               ORDER BY v.version_number DESC
             )
             FROM publishing_versions v
             WHERE v.publishing_record_id = p.id
               AND v.tenant_id = p.tenant_id
           ),
           '[]'::json
         ) AS versions

       FROM publishing_records p
       WHERE p.id = $1
         AND p.tenant_id = $2
       LIMIT 1`,
      [publishingRecordId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // CREATE PUBLISHING RECORD + INITIAL VERSION
  // --------------------------------------------------

  async createPublishingRecord(
    client: PoolClient,
    input: PublishingRecordInput
  ) {
    const recordResult = await client.query(
      `INSERT INTO publishing_records (
         tenant_id,
         content_type,
         source_id,
         title,
         status,
         created_by,
         updated_by
       )
       VALUES ($1, $2, $3, $4, 'draft', $5, $5)
       RETURNING *`,
      [
        input.tenantId,
        input.contentType,
        input.sourceId,
        input.title ?? null,
        input.createdBy ?? null,
      ]
    );

    const record = recordResult.rows[0];

    const versionResult = await client.query(
      `INSERT INTO publishing_versions (
         tenant_id,
         publishing_record_id,
         version_number,
         content_snapshot,
         status,
         created_by
       )
       VALUES ($1, $2, 1, $3::jsonb, 'draft', $4)
       RETURNING *`,
      [
        input.tenantId,
        record.id,
        JSON.stringify(input.contentSnapshot),
        input.createdBy ?? null,
      ]
    );

    const version = versionResult.rows[0];

    await this.createPublishingHistory(client, {
      tenantId: input.tenantId,
      publishingRecordId: record.id,
      publishingVersionId: version.id,
      action: "created",
      newStatus: "draft",
      performedBy: input.createdBy,
      remarks: "Publishing record created",
    });

    return {
      ...record,
      initialVersion: version,
    };
  },

  // --------------------------------------------------
  // CREATE NEW VERSION
  // --------------------------------------------------

  async createPublishingVersion(
    client: PoolClient,
    input: PublishingVersionInput
  ) {
    // Lock parent record to prevent concurrent version numbers.
    const recordResult = await client.query(
      `SELECT id, status
       FROM publishing_records
       WHERE id = $1
         AND tenant_id = $2
       FOR UPDATE`,
      [
        input.publishingRecordId,
        input.tenantId,
      ]
    );

    const record = recordResult.rows[0];

    if (!record) return null;

    const versionResult = await client.query(
      `SELECT COALESCE(MAX(version_number), 0)::int + 1
         AS "nextVersion"
       FROM publishing_versions
       WHERE publishing_record_id = $1
         AND tenant_id = $2`,
      [
        input.publishingRecordId,
        input.tenantId,
      ]
    );

    const nextVersion = versionResult.rows[0].nextVersion;

    const result = await client.query(
      `INSERT INTO publishing_versions (
         tenant_id,
         publishing_record_id,
         version_number,
         content_snapshot,
         status,
         created_by
       )
       VALUES ($1, $2, $3, $4::jsonb, 'draft', $5)
       RETURNING *`,
      [
        input.tenantId,
        input.publishingRecordId,
        nextVersion,
        JSON.stringify(input.contentSnapshot),
        input.createdBy ?? null,
      ]
    );

    await client.query(
      `UPDATE publishing_records
       SET updated_at = NOW(),
           updated_by = $1
       WHERE id = $2
         AND tenant_id = $3`,
      [
        input.createdBy ?? null,
        input.publishingRecordId,
        input.tenantId,
      ]
    );

    return result.rows[0];
  },

  // --------------------------------------------------
  // FIND VERSION
  // --------------------------------------------------

  async getPublishingVersion(
    tenantId: string,
    publishingRecordId: string,
    versionId: string
  ) {
    const result = await pool.query(
      `SELECT *
       FROM publishing_versions
       WHERE id = $1
         AND publishing_record_id = $2
         AND tenant_id = $3
       LIMIT 1`,
      [
        versionId,
        publishingRecordId,
        tenantId,
      ]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // PUBLISHING HISTORY
  // --------------------------------------------------

  async createPublishingHistory(
    client: PoolClient,
    input: PublishingHistoryInput
  ) {
    const result = await client.query(
      `INSERT INTO publishing_history (
         tenant_id,
         publishing_record_id,
         publishing_version_id,
         action,
         previous_status,
         new_status,
         remarks,
         performed_by,
         metadata
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
       RETURNING *`,
      [
        input.tenantId,
        input.publishingRecordId,
        input.publishingVersionId ?? null,
        input.action,
        input.previousStatus ?? null,
        input.newStatus ?? null,
        input.remarks ?? null,
        input.performedBy ?? null,
        JSON.stringify(input.metadata ?? {}),
      ]
    );

    return result.rows[0];
  },

  async getPublishingHistory(
    tenantId: string,
    publishingRecordId: string,
    limit = 50
  ) {
    const result = await pool.query(
      `SELECT
         h.id,
         h.action,
         h.previous_status AS "previousStatus",
         h.new_status AS "newStatus",
         h.remarks,
         h.performed_by AS "performedBy",
         h.publishing_version_id AS "publishingVersionId",
         h.metadata,
         h.created_at AS "createdAt"

       FROM publishing_history h
       WHERE h.tenant_id = $1
         AND h.publishing_record_id = $2
       ORDER BY h.created_at DESC
       LIMIT $3`,
      [
        tenantId,
        publishingRecordId,
        Math.min(Math.max(limit, 1), 200),
      ]
    );

    return result.rows;
  },

  // --------------------------------------------------
  // UPDATE PUBLISHING STATUS
  // --------------------------------------------------

  
  async updatePublishingStatus(
    client: PoolClient,
    tenantId: string,
    publishingRecordId: string,
    versionId: string,
    status: string,
    performedBy?: string | null
  ) {
    const recordResult = await client.query(
      `SELECT id, status, content_type, source_id
       FROM publishing_records
       WHERE id = $1
         AND tenant_id = $2
       FOR UPDATE`,
      [publishingRecordId, tenantId]
    );

    const record = recordResult.rows[0];

    if (!record) return null;

    const versionResult = await client.query(
      `SELECT id, status, content_snapshot
       FROM publishing_versions
       WHERE id = $1
         AND publishing_record_id = $2
         AND tenant_id = $3
       FOR UPDATE`,
      [versionId, publishingRecordId, tenantId]
    );

    const version = versionResult.rows[0];

    if (!version) return null;

    const previousStatus = record.status;

    const versionUpdate = await client.query(
      `UPDATE publishing_versions
       SET status = $1,
           published_by = CASE
             WHEN $2 = 'published' THEN $3
             ELSE published_by
           END,
           published_at = CASE
             WHEN $2 = 'published' THEN NOW()
             ELSE published_at
           END
       WHERE id = $4
         AND publishing_record_id = $5
         AND tenant_id = $6
       RETURNING *`,
      [
        status,
        status,
        performedBy ?? null,
        versionId,
        publishingRecordId,
        tenantId,
      ]
    );

    const recordUpdate = await client.query(
      `UPDATE publishing_records
       SET status = $1,
           published_at = CASE
             WHEN $2 = 'published' THEN NOW()
             ELSE published_at
           END,
           unpublished_at = CASE
             WHEN $3 = 'unpublished' THEN NOW()
             ELSE unpublished_at
           END,
           updated_by = $4,
           updated_at = NOW()
       WHERE id = $5
         AND tenant_id = $6
       RETURNING *`,
      [
        status,
        status,
        status,
        performedBy ?? null,
        publishingRecordId,
        tenantId,
      ]
    );

    // --------------------------------------------------
    // WEBSITE CONTENT MENU SYNCHRONIZATION
    // --------------------------------------------------

    if (
      record.content_type === "website_content" &&
      record.source_id
    ) {
      const menuKey = `website-content-${record.source_id}`;

      if (status === "published") {
        const snapshot = version.content_snapshot ?? {};

        const title =
          typeof snapshot.title === "string"
            ? snapshot.title.trim()
            : "";

        const slug =
          typeof snapshot.slug === "string"
            ? snapshot.slug.trim()
            : "";

        if (!title || !slug) {
          throw new Error(
            "Cannot publish website content: title or slug is missing."
          );
        }

        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
          throw new Error(
            "Cannot publish website content: invalid page slug."
          );
        }

        const menuResult = await client.query(
          `INSERT INTO connecthub_menus (
             tenant_id,
             parent_menu_id,
             menu_label,
             menu_key,
             route_path,
             menu_level,
             sort_order,
             is_active,
             is_visible,
             created_by,
             updated_by,
             menu_scope
           )
           VALUES (
             $1,
             NULL,
             $2,
             $3,
             $4,
             1,
             (
               SELECT COALESCE(MAX(sort_order), -1) + 1
               FROM connecthub_menus
               WHERE tenant_id = $1
                 AND menu_scope = 'WEBSITE'
                 AND parent_menu_id IS NULL
             ),
             TRUE,
             TRUE,
             $5,
             $5,
             'WEBSITE'
           )
           ON CONFLICT (tenant_id, menu_key)
           DO UPDATE SET
             menu_label = EXCLUDED.menu_label,
             route_path = EXCLUDED.route_path,
             is_active = TRUE,
             is_visible = TRUE,
             updated_by = EXCLUDED.updated_by,
             updated_at = NOW()
           WHERE connecthub_menus.menu_scope = 'WEBSITE'
           RETURNING menu_id`,
          [
            tenantId,
            title,
            menuKey,
            `/pages/${slug}`,
            performedBy ?? null,
          ]
        );

        if (menuResult.rowCount === 0) {
          throw new Error(
            "Website menu synchronization failed: menu key conflicts with a non-WEBSITE menu."
          );
        }
      } else {
        // Draft or unpublished pages must not appear in the public header.
        await client.query(
          `UPDATE connecthub_menus
           SET is_active = FALSE,
               is_visible = FALSE,
               updated_by = $1,
               updated_at = NOW()
           WHERE tenant_id = $2
             AND menu_key = $3
             AND menu_scope = 'WEBSITE'`,
          [
            performedBy ?? null,
            tenantId,
            menuKey,
          ]
        );
      }
    }

    await this.createPublishingHistory(client, {
      tenantId,
      publishingRecordId,
      publishingVersionId: versionId,
      action: status,
      previousStatus,
      newStatus: status,
      performedBy,
    });

    return {
      record: recordUpdate.rows[0],
      version: versionUpdate.rows[0],
    };
  },


  // --------------------------------------------------
  // CREATE SCHEDULE
  // --------------------------------------------------

  async createPublishingSchedule(
    client: PoolClient,
    tenantId: string,
    publishingRecordId: string,
    versionId: string,
    scheduledAt: string,
    createdBy?: string | null
  ) {
    const result = await client.query(
      `INSERT INTO publishing_schedules (
         tenant_id,
         publishing_record_id,
         publishing_version_id,
         scheduled_at,
         status,
         created_by
       )
       SELECT
         p.tenant_id,
         p.id,
         v.id,
         $4,
         'scheduled',
         $5
       FROM publishing_records p
       INNER JOIN publishing_versions v
         ON v.publishing_record_id = p.id
        AND v.tenant_id = p.tenant_id
       WHERE p.id = $1
         AND p.tenant_id = $2
         AND v.id = $3
       RETURNING *`,
      [
        publishingRecordId,
        tenantId,
        versionId,
        scheduledAt,
        createdBy ?? null,
      ]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // SCHEDULE LIST
  // --------------------------------------------------

  async getPublishingSchedules(
    tenantId: string,
    publishingRecordId?: string
  ) {
    const values: unknown[] = [tenantId];
    let condition = "";

    if (publishingRecordId) {
      values.push(publishingRecordId);
      condition = `AND s.publishing_record_id = $2`;
    }

    const result = await pool.query(
      `SELECT
         s.id,
         s.publishing_record_id AS "publishingRecordId",
         s.publishing_version_id AS "publishingVersionId",
         s.scheduled_at AS "scheduledAt",
         s.status,
         s.executed_at AS "executedAt",
         s.error_message AS "errorMessage",
         s.created_by AS "createdBy",
         s.created_at AS "createdAt"

       FROM publishing_schedules s
       WHERE s.tenant_id = $1
         ${condition}
       ORDER BY s.scheduled_at ASC`,
      values
    );

    return result.rows;
  },

  // --------------------------------------------------
  // CANCEL SCHEDULE
  // --------------------------------------------------

  async cancelPublishingSchedule(
    client: PoolClient,
    tenantId: string,
    scheduleId: string
  ) {
    const result = await client.query(
      `UPDATE publishing_schedules
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
         AND tenant_id = $2
         AND status = 'scheduled'
       RETURNING *`,
      [scheduleId, tenantId]
    );

    return result.rows[0] ?? null;
  },

  // --------------------------------------------------
  // DASHBOARD STATISTICS
  // --------------------------------------------------

  async getPublishingStats(tenantId: string) {
    const result = await pool.query(
      `SELECT
         COUNT(*)::int AS "totalRecords",

         COUNT(*) FILTER (
           WHERE status = 'published'
         )::int AS "publishedCount",

         COUNT(*) FILTER (
           WHERE status = 'draft'
         )::int AS "draftCount",

         COUNT(*) FILTER (
           WHERE status = 'scheduled'
         )::int AS "scheduledCount",

         COUNT(*) FILTER (
           WHERE status = 'unpublished'
         )::int AS "unpublishedCount"

       FROM publishing_records
       WHERE tenant_id = $1`,
      [tenantId]
    );

    const scheduleResult = await pool.query(
      `SELECT
         COUNT(*) FILTER (
           WHERE status = 'scheduled'
         )::int AS "pendingSchedules",

         COUNT(*) FILTER (
           WHERE status = 'failed'
         )::int AS "failedSchedules"

       FROM publishing_schedules
       WHERE tenant_id = $1`,
      [tenantId]
    );

    return {
      ...(result.rows[0] ?? {}),
      ...(scheduleResult.rows[0] ?? {}),
    };
  },

  // --------------------------------------------------
  // SOURCE MODULE SYNC
  // --------------------------------------------------

  /**
   * Reads the current tenant's source data and creates/updates publishing
   * records. Source statuses are kept inside content_snapshot; they are not
   * copied into publishing_records.status.
   *
   * A changed source creates a new DRAFT version. Existing published versions
   * are never overwritten and existing record publication status is retained.
   */
  async syncSourceModules(
    client: PoolClient,
    tenantId: string,
    performedBy?: string | null
  ) {
    const sourceRows: SourceSyncItem[] = [];

    // PRODUCTS
    const productsResult = await client.query(
      `SELECT
         p.id,
         p.sku,
         p.name,
         p.description,
         p.brand,
         p.category_id AS "categoryId",
         c.name AS "categoryName",
         p.barcode,
         p.base_price AS "basePrice",
         p.selling_price AS "sellingPrice",
         p.tax_rate AS "taxRate",
         p.uom,
         p.image_url AS "imageUrl",
         p.track_serial AS "trackSerial",
         p.status AS "sourceStatus",
         p.created_at AS "createdAt",
         p.updated_at AS "updatedAt"
       FROM products p
       LEFT JOIN categories c
         ON c.id = p.category_id
        AND c.tenant_id = p.tenant_id
       WHERE p.tenant_id = $1
       ORDER BY p.name ASC, p.id ASC`,
      [tenantId]
    );

    for (const row of productsResult.rows) {
      sourceRows.push({
        contentType: "products",
        sourceId: row.id,
        title: row.name || row.sku || "Untitled Product",
        contentSnapshot: { ...row },
      });
    }

    // CATEGORIES
    const categoriesResult = await client.query(
      `SELECT
         c.id,
         c.category_code AS "categoryCode",
         c.name,
         c.slug,
         c.description,
         c.parent_id AS "parentId",
         parent.name AS "parentName",
         c.image_url AS "imageUrl",
         c.sort_order AS "sortOrder",
         c.status AS "sourceStatus",
         c.created_at AS "createdAt",
         c.updated_at AS "updatedAt",
         (
           SELECT COUNT(*)::int
           FROM products p
           WHERE p.category_id = c.id
             AND p.tenant_id = c.tenant_id
         ) AS "productCount"
       FROM categories c
       LEFT JOIN categories parent
         ON parent.id = c.parent_id
        AND parent.tenant_id = c.tenant_id
       WHERE c.tenant_id = $1
       ORDER BY c.sort_order ASC, c.name ASC, c.id ASC`,
      [tenantId]
    );

    for (const row of categoriesResult.rows) {
      sourceRows.push({
        contentType: "categories",
        sourceId: row.id,
        title: row.name || "Untitled Category",
        contentSnapshot: { ...row },
      });
    }

    // PRICING (including quantity slabs)
    const pricingResult = await client.query(
      `SELECT
         pr.id,
         pr.pricing_code AS "pricingCode",
         pr.product_id AS "productId",
         p.sku,
         p.name AS "productName",
         p.category_id AS "categoryId",
         c.name AS "categoryName",
         pr.mrp,
         pr.selling_price AS "sellingPrice",
         pr.tax_rate AS "taxRate",
         pr.effective_from AS "effectiveFrom",
         pr.effective_to AS "effectiveTo",
         pr.status AS "sourceStatus",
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
               ) ORDER BY qs.min_qty ASC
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
        AND c.tenant_id = p.tenant_id
       WHERE pr.tenant_id = $1
       ORDER BY pr.created_at DESC, pr.id ASC`,
      [tenantId]
    );

    for (const row of pricingResult.rows) {
      sourceRows.push({
        contentType: "pricing",
        sourceId: row.id,
        title: row.pricingCode || `${row.sku || "Product"} Pricing`,
        contentSnapshot: { ...row },
      });
    }



    // BANNERS
const bannersResult = await client.query(
  `SELECT
     b.id,
     b.title,
     b.description,
     b.desktop_media_id AS "desktopMediaId",
     b.mobile_media_id AS "mobileMediaId",
     b.desktop_image_url AS "desktopImageUrl",
     b.mobile_image_url AS "mobileImageUrl",
     b.alt_text AS "altText",
     b.placement,
     b.target_url AS "targetUrl",
     b.cta_label AS "ctaLabel",
     b.sort_order AS "sortOrder",
     b.start_at AS "startAt",
     b.end_at AS "endAt",
     b.status AS "sourceStatus",
     b.published_at AS "publishedAt",
     b.created_at AS "createdAt",
     b.updated_at AS "updatedAt",
     dm.secure_url AS "desktopMediaUrl",
     mm.secure_url AS "mobileMediaUrl"
   FROM banners b
   LEFT JOIN media_assets dm
     ON dm.id = b.desktop_media_id
    AND dm.tenant_id = b.tenant_id
   LEFT JOIN media_assets mm
     ON mm.id = b.mobile_media_id
    AND mm.tenant_id = b.tenant_id
   WHERE b.tenant_id = $1
   ORDER BY b.sort_order ASC, b.created_at DESC, b.id ASC`,
  [tenantId]
);

for (const row of bannersResult.rows) {
  sourceRows.push({
    contentType: "banners",
    sourceId: row.id,
    title: row.title || "Untitled Banner",
    contentSnapshot: { ...row },
  });
}


    // WEBSITE CONTENT / CONTENT PAGES
const contentPagesResult = await client.query(
  `SELECT
     cp.id,
     cp.title,
     cp.slug,
     cp.excerpt,
     cp.content,
     cp.content_html AS "contentHtml",
     cp.seo_title AS "seoTitle",
     cp.seo_description AS "seoDescription",
     cp.seo_keywords AS "seoKeywords",
     cp.featured_image_id AS "featuredImageId",
     cp.featured_image_url AS "featuredImageUrl",
     cp.status AS "sourceStatus",
     cp.published_at AS "publishedAt",
     cp.created_at AS "createdAt",
     cp.updated_at AS "updatedAt",
     m.secure_url AS "featuredMediaUrl",
     m.alt_text AS "featuredImageAltText"
   FROM content_pages cp
   LEFT JOIN media_assets m
     ON m.id = cp.featured_image_id
    AND m.tenant_id = cp.tenant_id
   WHERE cp.tenant_id = $1
   ORDER BY cp.updated_at DESC, cp.id ASC`,
  [tenantId]
);

for (const row of contentPagesResult.rows) {
  sourceRows.push({
    contentType: "website_content",
    sourceId: row.id,
    title: row.title || "Untitled Page",
    contentSnapshot: { ...row },
  });
}

    // PROMOTIONS (including linked products; usage count is intentionally
    // excluded because usage is operational activity, not publishable content)
    const promotionsResult = await client.query(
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
         p.status AS "sourceStatus",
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
               ) ORDER BY pr.name ASC
             )
             FROM promotion_products pp
             INNER JOIN products pr
               ON pr.id = pp.product_id
              AND pr.tenant_id = pp.tenant_id
             WHERE pp.promotion_id = p.id
               AND pp.tenant_id = p.tenant_id
           ),
           '[]'::json
         ) AS products
       FROM promotions p
       WHERE p.tenant_id = $1
       ORDER BY p.priority DESC, p.created_at DESC, p.id ASC`,
      [tenantId]
    );

    for (const row of promotionsResult.rows) {
      sourceRows.push({
        contentType: "promotions",
        sourceId: row.id,
        title: row.name || row.promotionCode || "Untitled Promotion",
        contentSnapshot: { ...row },
      });
    }

    const summary = {
      totalSources: sourceRows.length,
      created: 0,
      updated: 0,
      unchanged: 0,
      byContentType: {
        products: { total: productsResult.rowCount ?? productsResult.rows.length, created: 0, updated: 0, unchanged: 0 },
        categories: { total: categoriesResult.rowCount ?? categoriesResult.rows.length, created: 0, updated: 0, unchanged: 0 },
        pricing: { total: pricingResult.rowCount ?? pricingResult.rows.length, created: 0, updated: 0, unchanged: 0 },
        promotions: { total: promotionsResult.rowCount ?? promotionsResult.rows.length, created: 0, updated: 0, unchanged: 0 },
        banners: {
  total: bannersResult.rowCount ?? bannersResult.rows.length,
  created: 0,
  updated: 0,
  unchanged: 0,
},
website_content: {
  total: contentPagesResult.rowCount ?? contentPagesResult.rows.length,
  created: 0,
  updated: 0,
  unchanged: 0,
},
      },
    };

    for (const source of sourceRows) {
      // Insert with ON CONFLICT so two simultaneous sync requests cannot
      // create duplicate publishing records for the same source entity.
      const inserted = await client.query(
        `INSERT INTO publishing_records (
           tenant_id, content_type, source_id, title, status, created_by, updated_by
         )
         VALUES ($1, $2, $3, $4, 'draft', $5, $5)
         ON CONFLICT (tenant_id, content_type, source_id) DO NOTHING
         RETURNING id, status, title`,
        [tenantId, source.contentType, source.sourceId, source.title, performedBy ?? null]
      );

      let record = inserted.rows[0] as { id: string; status: string; title: string } | undefined;

      if (record) {
        const versionResult = await client.query(
          `INSERT INTO publishing_versions (
             tenant_id, publishing_record_id, version_number,
             content_snapshot, status, created_by
           )
           VALUES ($1, $2, 1, $3::jsonb, 'draft', $4)
           RETURNING id, version_number`,
          [tenantId, record.id, JSON.stringify(source.contentSnapshot), performedBy ?? null]
        );

        await this.createPublishingHistory(client, {
          tenantId,
          publishingRecordId: record.id,
          publishingVersionId: versionResult.rows[0].id,
          action: "created",
          newStatus: "draft",
          performedBy,
          remarks: `Initial ${source.contentType} source synchronized`,
          metadata: { contentType: source.contentType, sourceId: source.sourceId },
        });

        summary.created += 1;
        summary.byContentType[source.contentType].created += 1;
        continue;
      }

      const existingResult = await client.query(
        `SELECT id, status, title
         FROM publishing_records
         WHERE tenant_id = $1
           AND content_type = $2
           AND source_id = $3
         FOR UPDATE`,
        [tenantId, source.contentType, source.sourceId]
      );
      record = existingResult.rows[0];

      // A conflict row should be visible after the insert statement. If it is
      // not, fail the transaction rather than silently dropping the source.
      if (!record) {
        throw new Error(`Unable to resolve publishing record for ${source.contentType}:${source.sourceId}`);
      }

      const latestVersionResult = await client.query(
        `SELECT id, version_number, status, content_snapshot AS "contentSnapshot"
         FROM publishing_versions
         WHERE tenant_id = $1
           AND publishing_record_id = $2
         ORDER BY version_number DESC
         LIMIT 1
         FOR UPDATE`,
        [tenantId, record.id]
      );
      const latestVersion = latestVersionResult.rows[0];

      if (!latestVersion) {
        const versionResult = await client.query(
          `INSERT INTO publishing_versions (
             tenant_id, publishing_record_id, version_number,
             content_snapshot, status, created_by
           )
           VALUES ($1, $2, 1, $3::jsonb, 'draft', $4)
           RETURNING id`,
          [tenantId, record.id, JSON.stringify(source.contentSnapshot), performedBy ?? null]
        );

        await this.createPublishingHistory(client, {
          tenantId,
          publishingRecordId: record.id,
          publishingVersionId: versionResult.rows[0].id,
          action: "created",
          newStatus: "draft",
          performedBy,
          remarks: `Missing initial version recreated for ${source.contentType}`,
          metadata: { contentType: source.contentType, sourceId: source.sourceId },
        });

        await client.query(
          `UPDATE publishing_records
           SET title = $1, updated_by = $2, updated_at = NOW()
           WHERE id = $3 AND tenant_id = $4`,
          [source.title, performedBy ?? null, record.id, tenantId]
        );
        summary.updated += 1;
        summary.byContentType[source.contentType].updated += 1;
        continue;
      }

      if (snapshotsAreEqual(latestVersion.contentSnapshot, source.contentSnapshot)) {
        if (record.title !== source.title) {
          await client.query(
            `UPDATE publishing_records
             SET title = $1, updated_by = $2, updated_at = NOW()
             WHERE id = $3 AND tenant_id = $4`,
            [source.title, performedBy ?? null, record.id, tenantId]
          );
          summary.updated += 1;
          summary.byContentType[source.contentType].updated += 1;
        } else {
          summary.unchanged += 1;
          summary.byContentType[source.contentType].unchanged += 1;
        }
        continue;
      }

      const newVersion = await this.createPublishingVersion(client, {
        tenantId,
        publishingRecordId: record.id,
        contentSnapshot: source.contentSnapshot,
        createdBy: performedBy,
      });

      if (!newVersion) {
        throw new Error(`Unable to create publishing version for ${source.contentType}:${source.sourceId}`);
      }

      await client.query(
        `UPDATE publishing_records
         SET title = $1, updated_by = $2, updated_at = NOW()
         WHERE id = $3 AND tenant_id = $4`,
        [source.title, performedBy ?? null, record.id, tenantId]
      );

      await this.createPublishingHistory(client, {
        tenantId,
        publishingRecordId: record.id,
        publishingVersionId: newVersion.id,
        action: "updated",
        previousStatus: latestVersion.status,
        newStatus: "draft",
        performedBy,
        remarks: `Source data changed; version ${newVersion.version_number} created as draft`,
        metadata: {
          contentType: source.contentType,
          sourceId: source.sourceId,
          previousVersionNumber: latestVersion.version_number,
          newVersionNumber: newVersion.version_number,
        },
      });

      summary.updated += 1;
      summary.byContentType[source.contentType].updated += 1;
    }

    return summary;
  },

  // --------------------------------------------------
  // DATABASE CLIENT
  // --------------------------------------------------

  getClient() {
    return pool.connect();
  },
};
