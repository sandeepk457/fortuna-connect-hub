
import { Router } from "express";

import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

import { bannersController } from "./banners.controller.js";

const router = Router();

// All Banner Studio APIs require authentication.
router.use(authMiddleware);

// List banners with search, filters and pagination.
router.get(
  "/",
  asyncHandler(bannersController.listBanners)
);

// Create a new banner as draft.
router.post(
  "/",
  asyncHandler(bannersController.createBanner)
);

// Get banner details.
router.get(
  "/:id",
  asyncHandler(bannersController.getBanner)
);

// Update banner details.
router.patch(
  "/:id",
  asyncHandler(bannersController.updateBanner)
);

// Delete an unpublished banner.
router.delete(
  "/:id",
  asyncHandler(bannersController.deleteBanner)
);

export default router;
