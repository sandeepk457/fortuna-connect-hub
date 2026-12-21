
import type { Request, Response } from "express";

import { pricingService } from "./pricing.service.js";
import { ApiResponse } from "../../../utils/ApiResponse.js";
import { ApiError } from "../../../utils/ApiError.js";

const ALLOWED_STATUSES = [
  "Draft",
  "Published",
  "Scheduled",
  "Expired",
] as const;

type PricingStatus = (typeof ALLOWED_STATUSES)[number];

interface PricingSlab {
  minQty: number;
  maxQty: number | null;
  price: number;
}

interface PricingPayload {
  productId: string;
  mrp: number;
  sellingPrice: number;
  taxRate: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  status: PricingStatus;
  slabs: PricingSlab[];
}

function getTenantId(req: Request): string {
  const tenantId = req.currentUser?.tenantId;

  if (!tenantId) {
    throw new ApiError(
      401,
      "Authenticated tenant not found",
      "TENANT_REQUIRED"
    );
  }

  return tenantId;
}

function getPricingId(req: Request): string {
  const id = req.params.id;

  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
  ) {
    throw new ApiError(
      400,
      "Invalid pricing ID",
      "INVALID_PRICING_ID"
    );
  }

  return id;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function parsePricingPayload(body: unknown): PricingPayload {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(
      400,
      "Invalid pricing request body",
      "VALIDATION_ERROR"
    );
  }

  const data = body as Record<string, unknown>;

  const productId = data.productId ?? data.product_id;

  if (
    typeof productId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId)
  ) {
    throw new ApiError(
      400,
      "Valid Product ID is required",
      "INVALID_PRODUCT_ID"
    );
  }

  function requiredNumber(
    value: unknown,
    field: string
  ): number {
    if (
      value === null ||
      value === undefined ||
      typeof value === "boolean" ||
      String(value).trim() === ""
    ) {
      throw new ApiError(
        400,
        `${field} is required`,
        "VALIDATION_ERROR"
      );
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new ApiError(
        400,
        `Invalid ${field}`,
        "VALIDATION_ERROR"
      );
    }

    return parsed;
  }

  const mrp = requiredNumber(data.mrp, "MRP");

  const sellingPrice = requiredNumber(
    data.sellingPrice ?? data.selling_price,
    "Selling Price"
  );

  const taxRate = requiredNumber(
    data.taxRate ?? data.tax_rate,
    "Tax Rate"
  );

  if (taxRate > 100) {
    throw new ApiError(
      400,
      "Tax Rate cannot exceed 100",
      "INVALID_TAX_RATE"
    );
  }

  const effectiveFrom =
    data.effectiveFrom ?? data.effective_from;

  const effectiveTo =
    data.effectiveTo ?? data.effective_to ?? null;

  if (
    typeof effectiveFrom !== "string" ||
    !isValidDate(effectiveFrom)
  ) {
    throw new ApiError(
      400,
      "Effective From must be a valid YYYY-MM-DD date",
      "INVALID_EFFECTIVE_FROM"
    );
  }

  if (
    effectiveTo !== null &&
    (typeof effectiveTo !== "string" ||
      !isValidDate(effectiveTo))
  ) {
    throw new ApiError(
      400,
      "Effective To must be a valid YYYY-MM-DD date",
      "INVALID_EFFECTIVE_TO"
    );
  }

  if (
    effectiveTo !== null &&
    effectiveTo < effectiveFrom
  ) {
    throw new ApiError(
      400,
      "Effective To cannot be earlier than Effective From",
      "INVALID_DATE_RANGE"
    );
  }

  const rawStatus = data.status ?? "Draft";

  if (
    typeof rawStatus !== "string" ||
    !ALLOWED_STATUSES.includes(rawStatus as PricingStatus)
  ) {
    throw new ApiError(
      400,
      "Invalid pricing status",
      "INVALID_STATUS"
    );
  }

  const rawSlabs = data.slabs ?? [];

  if (!Array.isArray(rawSlabs)) {
    throw new ApiError(
      400,
      "Slabs must be an array",
      "INVALID_SLABS"
    );
  }

  if (rawSlabs.length > 100) {
    throw new ApiError(
      400,
      "Maximum 100 quantity slabs are allowed",
      "SLAB_LIMIT_EXCEEDED"
    );
  }

  const slabs: PricingSlab[] = rawSlabs.map(
    (item: unknown, index: number) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new ApiError(
          400,
          `Invalid quantity slab ${index + 1}`,
          "INVALID_SLAB"
        );
      }

      const slab = item as Record<string, unknown>;

      const minQty = Number(slab.minQty);

      const maxQty =
        slab.maxQty === null ||
        slab.maxQty === undefined ||
        slab.maxQty === ""
          ? null
          : Number(slab.maxQty);

      const price = Number(slab.price ?? slab.unitPrice);

      if (
        !Number.isInteger(minQty) ||
        minQty < 1 ||
        (maxQty !== null &&
          (!Number.isInteger(maxQty) || maxQty < minQty)) ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        throw new ApiError(
          400,
          `Invalid quantity slab ${index + 1}`,
          "INVALID_SLAB"
        );
      }

      return { minQty, maxQty, price };
    }
  );

  const sortedSlabs = [...slabs].sort(
    (a, b) => a.minQty - b.minQty
  );

  for (let index = 1; index < sortedSlabs.length; index++) {
    const previous = sortedSlabs[index - 1];
    const current = sortedSlabs[index];

    if (
      previous.maxQty === null ||
      current.minQty <= previous.maxQty
    ) {
      throw new ApiError(
        400,
        "Quantity slabs must not overlap",
        "OVERLAPPING_SLABS"
      );
    }
  }

  return {
    productId,
    mrp,
    sellingPrice,
    taxRate,
    effectiveFrom,
    effectiveTo,
    status: rawStatus as PricingStatus,
    slabs,
  };
}

const TEMPLATE_HEADERS = [
  "SKU",
  "Product Name",
  "MRP",
  "Selling Price",
  "Tax Rate",
  "Effective From",
  "Effective To",
  "Min Qty",
  "Max Qty",
  "Slab Price",
  "Status",
];

export const pricingController = {
  // -----------------------------------------------
  // GET /pricing/import/template
  // -----------------------------------------------

  async downloadImportTemplate(
    _req: Request,
    res: Response
  ) {
    const rows = [
      TEMPLATE_HEADERS,
      [
        "SKU001",
        "Example Product",
        100,
        90,
        18,
        "2026-12-21",
        "",
        1,
        10,
        90,
        "Draft",
      ],
    ];
    const csv = rows
      .map((row) =>
        row
          .map((value) => {
            const cell = String(value ?? "");
            return /[",\r\n]/.test(cell)
              ? `"${cell.replace(/"/g, '""')}"`
              : cell;
          })
          .join(",")
      )
      .join("\r\n");

    res.setHeader(
      "Content-Type",
      "text/csv; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Fortuna_Pricing_Import_Template.csv"'
    );

    return res.status(200).send(csv);
  },

  // -----------------------------------------------
  // GET /pricing
  // -----------------------------------------------

  async getPricingRecords(
    req: Request,
    res: Response
  ) {
    const tenantId = getTenantId(req);

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1
    ) {
      throw new ApiError(
        400,
        "Invalid pagination parameters",
        "INVALID_PAGINATION"
      );
    }

    const result = await pricingService.getPricingRecords(
      tenantId,
      {
        search:
          typeof req.query.search === "string"
            ? req.query.search.trim()
            : undefined,
        status:
          typeof req.query.status === "string"
            ? req.query.status
            : undefined,
        page,
        limit,
      }
    );

    return res.status(200).json(
      new ApiResponse(
        "Pricing records retrieved successfully",
        result.records,
        { pagination: result.pagination }
      )
    );
  },

  // -----------------------------------------------
  // GET /pricing/:id
  // -----------------------------------------------

  async getPricingById(
    req: Request,
    res: Response
  ) {
    const tenantId = getTenantId(req);
    const pricingId = getPricingId(req);

    const result = await pricingService.getPricingById(
      tenantId,
      pricingId
    );

    return res.status(200).json(
      new ApiResponse(
        "Pricing record retrieved successfully",
        result
      )
    );
  },

  // -----------------------------------------------
  // POST /pricing
  // -----------------------------------------------

  async createPricing(
    req: Request,
    res: Response
  ) {
    const tenantId = getTenantId(req);
    const input = parsePricingPayload(req.body);

    const result = await pricingService.createPricing(
      {
        tenantId,
        productId: input.productId,
        mrp: input.mrp,
        sellingPrice: input.sellingPrice,
        taxRate: input.taxRate,
        effectiveFrom: input.effectiveFrom,
        effectiveTo: input.effectiveTo,
        status: input.status,
      },
      input.slabs
    );

    return res.status(201).json(
      new ApiResponse(
        "Pricing record created successfully",
        result
      )
    );
  },

  // -----------------------------------------------
  // PUT /pricing/:id
  // -----------------------------------------------

  async updatePricing(
    req: Request,
    res: Response
  ) {
    const tenantId = getTenantId(req);
    const pricingId = getPricingId(req);
    const input = parsePricingPayload(req.body);

    const result = await pricingService.updatePricing(
      tenantId,
      pricingId,
      {
        productId: input.productId,
        mrp: input.mrp,
        sellingPrice: input.sellingPrice,
        taxRate: input.taxRate,
        effectiveFrom: input.effectiveFrom,
        effectiveTo: input.effectiveTo,
        status: input.status,
      },
      input.slabs
    );

    return res.status(200).json(
      new ApiResponse(
        "Pricing record updated successfully",
        result
      )
    );
  },

  // -----------------------------------------------
  // PATCH /pricing/:id/status
  // -----------------------------------------------

  async updatePricingStatus(
    req: Request,
    res: Response
  ) {
    const tenantId = getTenantId(req);
    const pricingId = getPricingId(req);

    const status = req.body?.status;

    if (
      typeof status !== "string" ||
      !ALLOWED_STATUSES.includes(status as PricingStatus)
    ) {
      throw new ApiError(
        400,
        "Invalid pricing status",
        "INVALID_STATUS"
      );
    }

    const result = await pricingService.updatePricingStatus(
      tenantId,
      pricingId,
      status
    );

    return res.status(200).json(
      new ApiResponse(
        "Pricing status updated successfully",
        result
      )
    );
  },

  // -----------------------------------------------
  // DELETE /pricing/:id
  // -----------------------------------------------

  async deletePricing(
    req: Request,
    res: Response
  ) {
    const tenantId = getTenantId(req);
    const pricingId = getPricingId(req);

    const result = await pricingService.deletePricing(
      tenantId,
      pricingId
    );

    return res.status(200).json(
      new ApiResponse(
        "Pricing record deleted successfully",
        result
      )
    );
  },

  // -----------------------------------------------
  // POST /pricing/import/preview
  // -----------------------------------------------

  async previewImport(
    req: Request,
    res: Response
  ) {
    const tenantId = getTenantId(req);

    if (!req.file?.buffer) {
      throw new ApiError(
        400,
        "Please upload a CSV or Excel file",
        "IMPORT_FILE_REQUIRED"
      );
    }

    const result = await pricingService.previewImport(
      req.file.buffer,
      tenantId
    );

    return res.status(200).json(
      new ApiResponse(
        "Pricing import preview generated successfully",
        result
      )
    );
  },

  // -----------------------------------------------
  // POST /pricing/import/confirm
  // -----------------------------------------------

  async confirmImport(
    req: Request,
    res: Response
  ) {
    const tenantId = getTenantId(req);

    const records = req.body?.records;

    if (
      !Array.isArray(records) ||
      records.length === 0
    ) {
      throw new ApiError(
        400,
        "No pricing records provided for import",
        "EMPTY_IMPORT"
      );
    }

    if (records.length > 5000) {
      throw new ApiError(
        400,
        "Maximum 5000 pricing records are allowed",
        "IMPORT_LIMIT_EXCEEDED"
      );
    }

    const result = await pricingService.confirmImport(
      tenantId,
      records
    );

    return res.status(201).json(
      new ApiResponse(
        "Pricing import completed successfully",
        result
      )
    );
  },
};
