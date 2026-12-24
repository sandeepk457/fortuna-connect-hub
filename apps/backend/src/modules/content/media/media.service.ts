
import { pool } from "../../../config/database.js";
import { ApiError } from "../../../utils/ApiError.js";

export interface CreateMediaAssetInput {
  publicId: string;
  secureUrl: string;
  originalFilename?: string | null;
  format: string;
  resourceType?: string;
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  folder?: string | null;
  altText?: string | null;
}

export interface MediaListFilters {
  search?: string;
  page?: number;
  limit?: number;
}

export const mediaService = {
  async createMediaAsset(
    tenantId: string,
    userId: string,
    input: CreateMediaAssetInput
  ) {
    const query = `
      INSERT INTO media_assets (
        tenant_id,
        public_id,
        secure_url,
        original_filename,
        format,
        resource_type,
        width,
        height,
        file_size,
        folder,
        alt_text,
        uploaded_by
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12
      )
      RETURNING
        id,
        tenant_id AS "tenantId",
        public_id AS "publicId",
        secure_url AS "secureUrl",
        original_filename AS "originalFilename",
        format,
        resource_type AS "resourceType",
        width,
        height,
        file_size AS "fileSize",
        folder,
        alt_text AS "altText",
        uploaded_by AS "uploadedBy",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;

    const values = [
      tenantId,
      input.publicId,
      input.secureUrl,
      input.originalFilename ?? null,
      input.format,
      input.resourceType ?? "image",
      input.width ?? null,
      input.height ?? null,
      input.fileSize ?? null,
      input.folder ?? null,
      input.altText ?? null,
      userId || null,
    ];

    const result = await pool.query(query, values);

    if (!result.rows[0]) {
      throw new ApiError(
        500,
        "Unable to save media asset.",
        "MEDIA_SAVE_FAILED"
      );
    }

    return result.rows[0];
  },

  async getMediaAssets(
    tenantId: string,
    filters: MediaListFilters = {}
  ) {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(filters.limit) || 20)
    );
    const offset = (page - 1) * limit;
    const search = filters.search?.trim() || null;

    const countQuery = `
      SELECT COUNT(*)::int AS total
      FROM media_assets
      WHERE tenant_id = $1
        AND (
          $2::text IS NULL
          OR original_filename ILIKE '%' || $2 || '%'
          OR alt_text ILIKE '%' || $2 || '%'
          OR public_id ILIKE '%' || $2 || '%'
        )
    `;

    const dataQuery = `
      SELECT
        id,
        tenant_id AS "tenantId",
        public_id AS "publicId",
        secure_url AS "secureUrl",
        original_filename AS "originalFilename",
        format,
        resource_type AS "resourceType",
        width,
        height,
        file_size AS "fileSize",
        folder,
        alt_text AS "altText",
        uploaded_by AS "uploadedBy",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM media_assets
      WHERE tenant_id = $1
        AND (
          $2::text IS NULL
          OR original_filename ILIKE '%' || $2 || '%'
          OR alt_text ILIKE '%' || $2 || '%'
          OR public_id ILIKE '%' || $2 || '%'
        )
      ORDER BY created_at DESC
      LIMIT $3 OFFSET $4
    `;

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, [tenantId, search]),
      pool.query(dataQuery, [tenantId, search, limit, offset]),
    ]);

    const total = countResult.rows[0]?.total ?? 0;

    return {
      items: dataResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getMediaAssetById(
    tenantId: string,
    mediaId: string
  ) {
    const result = await pool.query(
      `
        SELECT
          id,
          tenant_id AS "tenantId",
          public_id AS "publicId",
          secure_url AS "secureUrl",
          original_filename AS "originalFilename",
          format,
          resource_type AS "resourceType",
          width,
          height,
          file_size AS "fileSize",
          folder,
          alt_text AS "altText",
          uploaded_by AS "uploadedBy",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
        FROM media_assets
        WHERE tenant_id = $1
          AND id = $2
        LIMIT 1
      `,
      [tenantId, mediaId]
    );

    if (!result.rows[0]) {
      throw new ApiError(
        404,
        "Media asset not found.",
        "MEDIA_NOT_FOUND"
      );
    }

    return result.rows[0];
  },

  async updateMediaAltText(
    tenantId: string,
    mediaId: string,
    altText: string | null
  ) {
    const result = await pool.query(
      `
        UPDATE media_assets
        SET
          alt_text = $3,
          updated_at = NOW()
        WHERE tenant_id = $1
          AND id = $2
        RETURNING
          id,
          public_id AS "publicId",
          secure_url AS "secureUrl",
          original_filename AS "originalFilename",
          format,
          width,
          height,
          file_size AS "fileSize",
          alt_text AS "altText",
          updated_at AS "updatedAt"
      `,
      [tenantId, mediaId, altText]
    );

    if (!result.rows[0]) {
      throw new ApiError(
        404,
        "Media asset not found.",
        "MEDIA_NOT_FOUND"
      );
    }

    return result.rows[0];
  },

  async deleteMediaAsset(
    tenantId: string,
    mediaId: string
  ) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const mediaResult = await client.query(
        `
          SELECT id, public_id, resource_type
          FROM media_assets
          WHERE tenant_id = $1
            AND id = $2
          FOR UPDATE
        `,
        [tenantId, mediaId]
      );

      const media = mediaResult.rows[0];

      if (!media) {
        throw new ApiError(
          404,
          "Media asset not found.",
          "MEDIA_NOT_FOUND"
        );
      }

      const referenceResult = await client.query(
        `
          SELECT
            EXISTS (
              SELECT 1
              FROM banners
              WHERE tenant_id = $1
                AND (
                  desktop_media_id = $2
                  OR mobile_media_id = $2
                )
            )
            OR
            EXISTS (
              SELECT 1
              FROM content_pages
              WHERE tenant_id = $1
                AND featured_image_id = $2
            ) AS is_referenced
        `,
        [tenantId, mediaId]
      );

      if (referenceResult.rows[0]?.is_referenced) {
        throw new ApiError(
          409,
          "This media asset is being used by a banner or content page. Remove its references before deleting it.",
          "MEDIA_ASSET_IN_USE"
        );
      }

      await client.query(
        `
          DELETE FROM media_assets
          WHERE tenant_id = $1
            AND id = $2
        `,
        [tenantId, mediaId]
      );

      await client.query("COMMIT");

      return media;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
};
