
import { Router } from "express";
import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { promotionsController } from "./promotions.controller.js";

const router = Router();

router.use(authMiddleware);

// Dashboard statistics
router.get(
  "/stats",
  asyncHandler(promotionsController.getPromotionStats)
);

// Product lookup
router.get(
  "/products",
  asyncHandler(promotionsController.getProducts)
);

// Promotion list
router.get(
  "/",
  asyncHandler(promotionsController.getPromotions)
);

// Promotion details
router.get(
  "/:id",
  asyncHandler(promotionsController.getPromotionById)
);

// Create promotion
router.post(
  "/",
  asyncHandler(promotionsController.createPromotion)
);

// Update promotion
router.put(
  "/:id",
  asyncHandler(promotionsController.updatePromotion)
);

// Update status
router.patch(
  "/:id/status",
  asyncHandler(promotionsController.updatePromotionStatus)
);

// Delete promotion
router.delete(
  "/:id",
  asyncHandler(promotionsController.deletePromotion)
);

export default router;
