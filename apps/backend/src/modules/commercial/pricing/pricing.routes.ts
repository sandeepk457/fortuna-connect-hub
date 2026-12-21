
import { Router } from "express";

import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

import { pricingController } from "./pricing.controller.js";
import { pricingImportUpload } from "./pricing.import.middleware.js";

const router = Router();

// All Pricing APIs require authentication
router.use(authMiddleware);

// --------------------------------------------------
// PRICING IMPORT APIs
// --------------------------------------------------

// Download CSV import template
router.get(
  "/import/template",
  asyncHandler(pricingController.downloadImportTemplate)
);

// Upload CSV / Excel file and preview validation results
router.post(
  "/import/preview",
  pricingImportUpload.single("file"),
  asyncHandler(pricingController.previewImport)
);

// Confirm validated import and save pricing records
router.post(
  "/import/confirm",
  asyncHandler(pricingController.confirmImport)
);

// --------------------------------------------------
// PRICING CRUD APIs
// --------------------------------------------------

// Get pricing records with search, status filter and pagination
router.get(
  "/",
  asyncHandler(pricingController.getPricingRecords)
);

// Get pricing record by ID
router.get(
  "/:id",
  asyncHandler(pricingController.getPricingById)
);

// Create pricing record
router.post(
  "/",
  asyncHandler(pricingController.createPricing)
);

// Update pricing record
router.put(
  "/:id",
  asyncHandler(pricingController.updatePricing)
);

// Update pricing status
router.patch(
  "/:id/status",
  asyncHandler(pricingController.updatePricingStatus)
);

// Delete pricing record
router.delete(
  "/:id",
  asyncHandler(pricingController.deletePricing)
);

export default router;
