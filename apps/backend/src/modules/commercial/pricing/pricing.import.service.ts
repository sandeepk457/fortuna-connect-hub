
import * as XLSX from "xlsx";
import { pricingRepository } from "./pricing.repository.js";

export interface PricingImportRecord {
  productId: string;
  sku: string;
  productName: string;
  mrp: number;
  sellingPrice: number;
  taxRate: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  status: "Draft" | "Published" | "Scheduled" | "Expired";
  slabs: {
    minQty: number;
    maxQty: number | null;
    price: number;
  }[];
  sourceRows: number[];
}

interface ImportError {
  row: number;
  sku: string;
  message: string;
}

const ALLOWED_STATUSES = [
  "Draft",
  "Published",
  "Scheduled",
  "Expired",
] as const;

function cleanString(value: unknown): string {
  return String(value ?? "").trim();
}

function parseNumber(value: unknown): number | null {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    typeof value === "boolean"
  ) {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
}

function parseDate(value: unknown): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);

    if (!date) return null;

    const month = String(date.m).padStart(2, "0");
    const day = String(date.d).padStart(2, "0");

    return `${date.y}-${month}-${day}`;
  }

  const text = cleanString(value);

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date = new Date(`${text}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === text
      ? text
      : null;
  }

  return null;
}

function validDateRange(
  from: string,
  to: string | null
): boolean {
  return to === null || to >= from;
}

function getCell(
  row: Record<string, unknown>,
  ...names: string[]
): unknown {
  const normalized = new Map(
    Object.entries(row).map(([key, value]) => [
      key.trim().toLowerCase().replace(/[\s_-]+/g, ""),
      value,
    ])
  );

  for (const name of names) {
    const value = normalized.get(
      name.toLowerCase().replace(/[\s_-]+/g, "")
    );

    if (value !== undefined) return value;
  }

  return undefined;
}

export async function previewPricingImport(
  fileBuffer: Buffer,
  tenantId: string
) {
  if (!fileBuffer || fileBuffer.length === 0) {
    throw new Error("Uploaded file is empty");
  }

  const workbook = XLSX.read(fileBuffer, {
    type: "buffer",
    cellDates: true,
  });

  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error("No worksheet found in uploaded file");
  }

  const worksheet = workbook.Sheets[sheetName];

  const rawRows = XLSX.utils.sheet_to_json<
    Record<string, unknown>
  >(worksheet, {
    defval: "",
    raw: true,
  });

  if (rawRows.length === 0) {
    throw new Error("Uploaded file contains no data rows");
  }

  if (rawRows.length > 5000) {
    throw new Error("Maximum 5000 rows are allowed per import");
  }

  const errors: ImportError[] = [];

  const parsedRows = rawRows.map((row, index) => {
    const rowNumber = index + 2;

    const sku = cleanString(getCell(row, "SKU"));
    const productName = cleanString(
      getCell(row, "Product Name", "Product")
    );

    const mrp = parseNumber(getCell(row, "MRP"));
    const sellingPrice = parseNumber(
      getCell(row, "Selling Price", "SellingPrice")
    );
    const taxRate = parseNumber(
      getCell(row, "Tax Rate", "TaxRate")
    );

    const effectiveFrom = parseDate(
      getCell(row, "Effective From", "EffectiveFrom")
    );

    const effectiveToRaw = getCell(
      row,
      "Effective To",
      "EffectiveTo"
    );

    const effectiveTo =
      effectiveToRaw === "" || effectiveToRaw === null
        ? null
        : parseDate(effectiveToRaw);

    const minQty = parseNumber(getCell(row, "Min Qty", "MinQty"));
    const maxQtyRaw = getCell(row, "Max Qty", "MaxQty");
    const maxQty =
      maxQtyRaw === "" || maxQtyRaw === null
        ? null
        : parseNumber(maxQtyRaw);

    const slabPrice = parseNumber(
      getCell(row, "Slab Price", "Unit Price", "Price")
    );

    const rawStatus = cleanString(getCell(row, "Status")) || "Draft";

    const rowErrors: string[] = [];

    if (!sku) rowErrors.push("SKU is required");
    if (!productName) rowErrors.push("Product Name is required");

    if (mrp === null || mrp < 0) {
      rowErrors.push("Invalid MRP");
    }

    if (sellingPrice === null || sellingPrice < 0) {
      rowErrors.push("Invalid Selling Price");
    }

    if (taxRate === null || taxRate < 0 || taxRate > 100) {
      rowErrors.push("Tax Rate must be between 0 and 100");
    }

    if (!effectiveFrom) {
      rowErrors.push("Valid Effective From date is required");
    }

    if (effectiveToRaw !== "" && effectiveToRaw !== null && !effectiveTo) {
      rowErrors.push("Invalid Effective To date");
    }

    if (
      effectiveFrom &&
      !validDateRange(effectiveFrom, effectiveTo)
    ) {
      rowErrors.push("Effective To cannot be before Effective From");
    }

    if (
      !ALLOWED_STATUSES.includes(
        rawStatus as (typeof ALLOWED_STATUSES)[number]
      )
    ) {
      rowErrors.push("Invalid pricing status");
    }

    const hasAnySlabValue =
      minQty !== null ||
      maxQty !== null ||
      slabPrice !== null;

    let slab:
      | { minQty: number; maxQty: number | null; price: number }
      | null = null;

    if (hasAnySlabValue) {
      if (
        minQty === null ||
        !Number.isInteger(minQty) ||
        minQty < 1 ||
        (maxQty !== null &&
          (!Number.isInteger(maxQty) || maxQty < minQty)) ||
        slabPrice === null ||
        slabPrice < 0
      ) {
        rowErrors.push("Invalid quantity slab");
      } else {
        slab = {
          minQty,
          maxQty,
          price: slabPrice,
        };
      }
    }

    return {
      rowNumber,
      sku,
      productName,
      mrp,
      sellingPrice,
      taxRate,
      effectiveFrom,
      effectiveTo,
      status: rawStatus,
      slab,
      rowErrors,
    };
  });

  const skus = [
    ...new Set(
      parsedRows
        .filter((row) => row.sku)
        .map((row) => row.sku)
    ),
  ];

  const products = await pricingRepository.getProductsBySkus(
    tenantId,
    skus
  );

  const productMap = new Map(
    products.map((product: {
      id: string;
      sku: string;
      name: string;
    }) => [product.sku.toLowerCase(), product])
  );

  const validRecords: PricingImportRecord[] = [];

  for (const row of parsedRows) {
    if (row.rowErrors.length > 0) {
      for (const message of row.rowErrors) {
        errors.push({
          row: row.rowNumber,
          sku: row.sku,
          message,
        });
      }
      continue;
    }

    const product = productMap.get(row.sku.toLowerCase());

    if (!product) {
      errors.push({
        row: row.rowNumber,
        sku: row.sku,
        message: "SKU not found in this tenant's Product Master",
      });
      continue;
    }

    if (
      product.name.trim().toLowerCase() !==
      row.productName.trim().toLowerCase()
    ) {
      errors.push({
        row: row.rowNumber,
        sku: row.sku,
        message: "Product Name does not match Product Master",
      });
      continue;
    }

    const record: PricingImportRecord = {
      productId: product.id,
      sku: row.sku,
      productName: row.productName,
      mrp: row.mrp!,
      sellingPrice: row.sellingPrice!,
      taxRate: row.taxRate!,
      effectiveFrom: row.effectiveFrom!,
      effectiveTo: row.effectiveTo,
      status: row.status as PricingImportRecord["status"],
      slabs: row.slab ? [row.slab] : [],
      sourceRows: [row.rowNumber],
    };

    validRecords.push(record);
  }

  return {
    totalRows: rawRows.length,
    validRows: validRecords.length,
    invalidRows: errors.length > 0
      ? new Set(errors.map((error) => error.row)).size
      : 0,
    records: validRecords,
    errors,
    canImport: validRecords.length > 0 && errors.length === 0,
  };
}
