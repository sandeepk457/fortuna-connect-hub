import { Router } from "express";
import { storefrontController } from "./storefront.controller.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();

// Public storefront homepage data
router.get(
  "/:tenantSlug/home",
  asyncHandler(storefrontController.getHome)
);

// Individual published content page
router.get(
  "/:tenantSlug/pages/:slug",
  asyncHandler(storefrontController.getPage)
);

// Published content by type
router.get(
  "/:tenantSlug/:contentType",
  asyncHandler(storefrontController.getContent)
);

export default router;