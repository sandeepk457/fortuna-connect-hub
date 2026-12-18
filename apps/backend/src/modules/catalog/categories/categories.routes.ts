
import { Router } from "express";
import { categoriesController } from "./categories.controller.js";
import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

const router = Router();

// All Category Master APIs require authentication.
router.use(authMiddleware);

// Category list
router.get("/", asyncHandler(categoriesController.list));

// Category details
router.get("/:id", asyncHandler(categoriesController.getById));

// Create category
router.post("/", asyncHandler(categoriesController.create));

// Update category
router.put("/:id", asyncHandler(categoriesController.update));

// Activate / Deactivate category
router.patch("/:id/status", asyncHandler(categoriesController.updateStatus));

export default router;
