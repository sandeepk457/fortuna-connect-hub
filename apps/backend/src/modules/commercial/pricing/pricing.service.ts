
import { pricingRepository } from "./pricing.repository.js";
import type {
  PricingRecordInput,
  PricingSlabInput,
} from "./pricing.repository.js";

import { ApiError } from "../../../utils/ApiError.js";

type PricingImportRecord = {
  productId: string;
  sku: string;
  productName: string;
  mrp: number;
  sellingPrice: number;
  taxRate: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  status: string;
  slabs: PricingSlabInput[];
  sourceRows: number[];
};

const ALLOWED_STATUSES = [
  "Draft",
  "Published",
  "Scheduled",
  "Expired",
];

export const pricingService = {
  async getPricingRecords(
    tenantId: string,
    options: {
      search?: string;
      status?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 10));

    if (
      options.status &&
      options.status !== "All" &&
      !ALLOWED_STATUSES.includes(options.status)
    ) {
      throw new ApiError(400, "Invalid pricing status", "INVALID_STATUS");
    }

    const result = await pricingRepository.getPricingList({
      tenantId,
      search: options.search,
      status: options.status,
      limit,
      offset: (page - 1) * limit,
    });

    return {
      records: result.rows,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
  },

  async getPricingById(tenantId: string, pricingId: string) {
    const record = await pricingRepository.getPricingById(
      tenantId,
      pricingId
    );

    if (!record) {
      throw new ApiError(404, "Pricing record not found", "PRICING_NOT_FOUND");
    }

    return record;
  },

  async createPricing(
    input: PricingRecordInput,
    slabs: PricingSlabInput[]
  ) {
    const client = await pricingRepository.getClient();

    try {
      await client.query("BEGIN");

      const product = await pricingRepository.verifyProduct(
        client,
        input.tenantId,
        input.productId
      );

      if (!product) {
        throw new ApiError(
          404,
          "Product not found for this tenant",
          "PRODUCT_NOT_FOUND"
        );
      }

      const pricing = await pricingRepository.createPricing(client, input);

      await pricingRepository.insertSlabs(
        client,
        pricing.id,
        slabs
      );

      await client.query("COMMIT");

      return {
        ...pricing,
        slabs,
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  async updatePricing(
    tenantId: string,
    pricingId: string,
    input: Omit<PricingRecordInput, "tenantId">,
    slabs: PricingSlabInput[]
  ) {
    const client = await pricingRepository.getClient();

    try {
      await client.query("BEGIN");

      const existing = await pricingRepository.findPricingForUpdate(
        client,
        pricingId,
        tenantId
      );

      if (!existing) {
        throw new ApiError(
          404,
          "Pricing record not found",
          "PRICING_NOT_FOUND"
        );
      }

      const product = await pricingRepository.verifyProduct(
        client,
        tenantId,
        input.productId
      );

      if (!product) {
        throw new ApiError(
          404,
          "Product not found for this tenant",
          "PRODUCT_NOT_FOUND"
        );
      }

      const updated = await pricingRepository.updatePricing(
        client,
        pricingId,
        tenantId,
        {
          ...input,
          tenantId,
        }
      );

      await pricingRepository.deleteSlabs(client, pricingId);

      await pricingRepository.insertSlabs(
        client,
        pricingId,
        slabs
      );

      await client.query("COMMIT");

      return {
        ...updated,
        slabs,
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  async updatePricingStatus(
    tenantId: string,
    pricingId: string,
    status: string
  ) {
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new ApiError(400, "Invalid pricing status", "INVALID_STATUS");
    }

    const updated = await pricingRepository.updatePricingStatus(
      tenantId,
      pricingId,
      status
    );

    if (!updated) {
      throw new ApiError(
        404,
        "Pricing record not found",
        "PRICING_NOT_FOUND"
      );
    }

    return updated;
  },

  async deletePricing(tenantId: string, pricingId: string) {
    try {
      const deleted = await pricingRepository.deletePricing(
        tenantId,
        pricingId
      );

      if (!deleted) {
        throw new ApiError(
          404,
          "Pricing record not found",
          "PRICING_NOT_FOUND"
        );
      }

      return deleted;
    } catch (error) {
      const dbError = error as { code?: string };

      if (dbError.code === "23503") {
        throw new ApiError(
          409,
          "Pricing record is linked to another record",
          "RELATED_RECORD_EXISTS"
        );
      }

      throw error;
    }
  },

  // -----------------------------------------------
  // IMPORT: PREVIEW
  // -----------------------------------------------

  async previewImport(fileBuffer: Buffer, tenantId: string) {
    void fileBuffer;
    void tenantId;
    throw new ApiError(
      501,
      "Pricing import preview is unavailable",
      "IMPORT_PREVIEW_UNAVAILABLE"
    );
  },

  // -----------------------------------------------
  // IMPORT: CONFIRM
  // -----------------------------------------------

  async confirmImport(
    tenantId: string,
    records: PricingImportRecord[]
  ) {
    if (!Array.isArray(records) || records.length === 0) {
      throw new ApiError(
        400,
        "No valid pricing records supplied for import",
        "EMPTY_IMPORT"
      );
    }

    if (records.length > 5000) {
      throw new ApiError(
        400,
        "Maximum 5000 pricing records are allowed per import",
        "IMPORT_LIMIT_EXCEEDED"
      );
    }

    const client = await pricingRepository.getClient();

    const imported: {
      sku: string;
      pricingId: string;
      pricingCode: string;
      sourceRows: number[];
    }[] = [];

    try {
      await client.query("BEGIN");

      for (const record of records) {
        const product = await pricingRepository.verifyProduct(
          client,
          tenantId,
          record.productId
        );

        if (
          !product ||
          product.sku.toLowerCase() !== record.sku.toLowerCase() ||
          product.name.trim().toLowerCase() !==
            record.productName.trim().toLowerCase()
        ) {
          throw new ApiError(
            409,
            `Product ${record.sku} changed or is no longer available. Please preview the file again.`,
            "IMPORT_PRODUCT_CHANGED"
          );
        }

        const input: PricingRecordInput = {
          tenantId,
          productId: record.productId,
          mrp: record.mrp,
          sellingPrice: record.sellingPrice,
          taxRate: record.taxRate,
          effectiveFrom: record.effectiveFrom,
          effectiveTo: record.effectiveTo,
          status: record.status,
        };

        const pricing = await pricingRepository.createPricing(
          client,
          input
        );

        await pricingRepository.insertSlabs(
          client,
          pricing.id,
          record.slabs
        );

        imported.push({
          sku: record.sku,
          pricingId: pricing.id,
          pricingCode: pricing.pricing_code,
          sourceRows: record.sourceRows,
        });
      }

      await client.query("COMMIT");

      return {
        totalRecords: records.length,
        importedRecords: imported.length,
        failedRecords: 0,
        records: imported,
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
};
