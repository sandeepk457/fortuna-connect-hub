
import { pricingRepository } from "./pricing.repository.js";
import * as XLSX from "xlsx";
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



function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function parseNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(
    String(value).replace(/[₹,\s]/g, "")
  );

  return Number.isFinite(parsed) ? parsed : null;
}


function parseImportDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);

    if (date) {
      return [
        date.y,
        String(date.m).padStart(2, "0"),
        String(date.d).padStart(2, "0"),
      ].join("-");
    }
  }

  const text = String(value ?? "").trim();

  if (!text) return null;

  // YYYY-MM-DD
  let match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (match) {
    const [, year, month, day] = match;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));

    return date.getUTCFullYear() === Number(year) &&
      date.getUTCMonth() === Number(month) - 1 &&
      date.getUTCDate() === Number(day)
      ? text
      : null;
  }

  // DD-MM-YYYY or DD/MM/YYYY
  match = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);

  if (match) {
    const [, day, month, year] = match;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));

    if (
      date.getUTCFullYear() !== Number(year) ||
      date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day)
    ) {
      return null;
    }

    return `${year}-${month}-${day}`;
  }

  return null;
}


function isBlankRow(row: unknown[]): boolean {
  return row.every(
    (value) => value === null || value === undefined || String(value).trim() === ""
  );
}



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
  if (!fileBuffer || !fileBuffer.length) {
    throw new ApiError(400, "Uploaded file is empty", "EMPTY_IMPORT_FILE");
  }

  let workbook: XLSX.WorkBook;

  try {
    workbook = XLSX.read(fileBuffer, {
      type: "buffer",
      cellDates: true,
    });
  } catch {
    throw new ApiError(
      400,
      "Unable to read the uploaded file",
      "INVALID_IMPORT_FILE"
    );
  }

  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new ApiError(400, "No worksheet found", "EMPTY_WORKBOOK");
  }

  const sheet = workbook.Sheets[sheetName];

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    raw: true,
  });

  if (rows.length < 2) {
    throw new ApiError(
      400,
      "Import file has no data rows",
      "EMPTY_IMPORT_DATA"
    );
  }

  const headers = rows[0].map(normalizeHeader);

  const requiredHeaders = [
    "sku",
    "productname",
    "mrp",
    "sellingprice",
    "taxrate",
    "effectivefrom",
    "effectiveto",
    "minqty",
    "maxqty",
    "slabprice",
    "status",
  ];

  const missingHeaders = requiredHeaders.filter(
    (header) => !headers.includes(header)
  );

  if (missingHeaders.length) {
    throw new ApiError(
      400,
      `Missing columns: ${missingHeaders.join(", ")}`,
      "INVALID_IMPORT_HEADERS"
    );
  }

  const column = (name: string) => headers.indexOf(name);

  const errors: {
    row: number;
    sku: string;
    errors: string[];
  }[] = [];

  const parsedRows: {
    rowNumber: number;
    sku: string;
    productName: string;
    mrp: number;
    sellingPrice: number;
    taxRate: number;
    effectiveFrom: string;
    effectiveTo: string | null;
    status: string;
    slab: PricingSlabInput;
    groupKey: string;
  }[] = [];

  const dataRows = rows.slice(1);

  for (let index = 0; index < dataRows.length; index++) {
    const row = dataRows[index];

    if (isBlankRow(row)) continue;

    const rowNumber = index + 2;
    const rowErrors: string[] = [];

    const sku = String(row[column("sku")] ?? "").trim();
    const productName = String(
      row[column("productname")] ?? ""
    ).trim();

    const mrp = parseNumber(row[column("mrp")]);
    const sellingPrice = parseNumber(row[column("sellingprice")]);
    const taxRate = parseNumber(row[column("taxrate")]);

    const effectiveFrom = parseImportDate(
      row[column("effectivefrom")]
    );

    const effectiveToRaw = row[column("effectiveto")];
    const effectiveTo = String(effectiveToRaw ?? "").trim()
      ? parseImportDate(effectiveToRaw)
      : null;

    const minQty = parseNumber(row[column("minqty")]);

    const maxQtyRaw = row[column("maxqty")];
    const maxQty = String(maxQtyRaw ?? "").trim()
      ? parseNumber(maxQtyRaw)
      : null;

    const slabPrice = parseNumber(row[column("slabprice")]);

    const rawStatus = String(
      row[column("status")] ?? "Draft"
    ).trim();

    const status = rawStatus || "Draft";

    if (!sku) rowErrors.push("SKU is required");
    if (!productName) rowErrors.push("Product Name is required");

    if (mrp === null || mrp <= 0) {
      rowErrors.push("MRP must be greater than zero");
    }

    if (sellingPrice === null || sellingPrice <= 0) {
      rowErrors.push("Selling Price must be greater than zero");
    }

    if (taxRate === null || taxRate < 0 || taxRate > 100) {
      rowErrors.push("Tax Rate must be between 0 and 100");
    }

    if (!effectiveFrom) {
      rowErrors.push("Invalid or missing Effective From date");
    }

    if (String(effectiveToRaw ?? "").trim() && !effectiveTo) {
      rowErrors.push("Invalid Effective To date");
    }

    if (
      effectiveFrom &&
      effectiveTo &&
      effectiveTo < effectiveFrom
    ) {
      rowErrors.push("Effective To cannot be before Effective From");
    }

    if (
      minQty === null ||
      !Number.isInteger(minQty) ||
      minQty < 1
    ) {
      rowErrors.push("Min Qty must be a positive integer");
    }

    if (
      maxQty !== null &&
      (!Number.isInteger(maxQty) || maxQty < 1)
    ) {
      rowErrors.push("Max Qty must be a positive integer");
    }

    if (
      minQty !== null &&
      maxQty !== null &&
      maxQty < minQty
    ) {
      rowErrors.push("Max Qty cannot be less than Min Qty");
    }

    if (slabPrice === null || slabPrice <= 0) {
      rowErrors.push("Slab Price must be greater than zero");
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      rowErrors.push(`Invalid status: ${status}`);
    }

    if (rowErrors.length) {
      errors.push({ row: rowNumber, sku, errors: rowErrors });
      continue;
    }

    const groupKey = JSON.stringify([
      sku.toLowerCase(),
      productName.toLowerCase(),
      mrp,
      sellingPrice,
      taxRate,
      effectiveFrom,
      effectiveTo,
      status,
    ]);

    parsedRows.push({
      rowNumber,
      sku,
      productName,
      mrp: mrp!,
      sellingPrice: sellingPrice!,
      taxRate: taxRate!,
      effectiveFrom: effectiveFrom!,
      effectiveTo,
      status,
      slab: {
        minQty: minQty!,
        maxQty,
        price: slabPrice!,
      },
      groupKey,
    });
  }

  const uniqueSkus = [
    ...new Set(parsedRows.map((row) => row.sku)),
  ];

  const products = uniqueSkus.length
    ? await pricingRepository.getProductsBySkus(tenantId, uniqueSkus)
    : [];

  const productMap = new Map(
    products.map((product: any) => [
      String(product.sku).toLowerCase(),
      product,
    ])
  );

  const groups = new Map<string, PricingImportRecord>();

  const invalidGroups = new Set<string>();

  for (const row of parsedRows) {
    const product = productMap.get(row.sku.toLowerCase());

    if (
      !product ||
      String(product.name).trim().toLowerCase() !==
        row.productName.trim().toLowerCase()
    ) {
      errors.push({
        row: row.rowNumber,
        sku: row.sku,
        errors: [
          !product
            ? "SKU not found for this tenant"
            : "Product Name does not match the SKU",
        ],
      });

      invalidGroups.add(row.groupKey);
      continue;
    }

    let record = groups.get(row.groupKey);

    if (!record) {
      record = {
        productId: product.id,
        sku: row.sku,
        productName: row.productName,
        mrp: row.mrp,
        sellingPrice: row.sellingPrice,
        taxRate: row.taxRate,
        effectiveFrom: row.effectiveFrom,
        effectiveTo: row.effectiveTo,
        status: row.status,
        slabs: [],
        sourceRows: [],
      };

      groups.set(row.groupKey, record);
    }

    record.slabs.push(row.slab);
    record.sourceRows.push(row.rowNumber);
  }

  for (const [key, record] of groups) {
    record.slabs.sort((a, b) => a.minQty - b.minQty);

    let previousMax: number | null = null;
    let invalid = false;

    for (let index = 0; index < record.slabs.length; index++) {
      const slab = record.slabs[index];

      if (index > 0) {
        if (
          previousMax === null ||
          slab.minQty <= previousMax
        ) {
          errors.push({
            row: record.sourceRows[index],
            sku: record.sku,
            errors: ["Quantity slab ranges overlap"],
          });

          invalid = true;
        }
      }

      previousMax = slab.maxQty;
    }

    if (invalid) invalidGroups.add(key);
  }

  const validRecords = [...groups.entries()]
  .filter(([key]) => !invalidGroups.has(key))
  .map(([, record]) => record);

const validRows = validRecords.reduce(
  (total, record) => total + record.sourceRows.length,
  0
);

const invalidRows = new Set(
  errors.map((item) => item.row)
).size;

return {
  totalRows: dataRows.filter((row) => !isBlankRow(row)).length,
  validRows,
  validRecords: validRecords.length,
  invalidRows,
  records: validRecords,
  errors,
  canImport: validRecords.length > 0,
};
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
