
import { Router } from "express";

import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

import { mediaController } from "./media.controller.js";
import { mediaImageUpload } from "./media.upload.middleware.js";

const router = Router();

router.use(authMiddleware);

// Upload media to Cloudinary and save metadata in PostgreSQL.
router.post(
  "/upload",
  mediaImageUpload.single("image"),
  asyncHandler(mediaController.uploadMedia)
);

// List tenant media assets with search and pagination.
router.get(
  "/",
  asyncHandler(mediaController.getMediaAssets)
);

// Get one media asset.
router.get(
  "/:id",
  asyncHandler(mediaController.getMediaAssetById)
);

// Update media alt text.
router.patch(
  "/:id/alt-text",
  asyncHandler(mediaController.updateMediaAltText)
);

// Delete media asset.
router.delete(
  "/:id",
  asyncHandler(mediaController.deleteMediaAsset)
);

export default router;
