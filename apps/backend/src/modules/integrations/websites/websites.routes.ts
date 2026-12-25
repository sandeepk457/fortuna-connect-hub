
import { Router } from "express";

import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

import { websitesController } from "./websites.controller.js";

const router = Router();

router.use(authMiddleware);

// List website pages
router.get(
  "/",
  asyncHandler(websitesController.getPages)
);

// Create website page
router.post(
  "/",
  asyncHandler(websitesController.createPage)
);

// Get page details
router.get(
  "/:id",
  asyncHandler(websitesController.getPageById)
);

// Update page
router.put(
  "/:id",
  asyncHandler(websitesController.updatePage)
);

// Update page status
router.patch(
  "/:id/status",
  asyncHandler(websitesController.updatePageStatus)
);

// Delete draft or archived page
router.delete(
  "/:id",
  asyncHandler(websitesController.deletePage)
);

export default router;
