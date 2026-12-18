import { Router } from "express";
import { tenantsController } from "./tenants.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { requireRoles } from "../../middleware/permission.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();

console.log("🔥 TENANTS ROUTER MODULE LOADED");

// TEMPORARY DEBUG ROUTE
router.get("/debug", (_req, res) => {
  console.log("🔥 TENANTS DEBUG ROUTE HIT");

  res.status(200).json({
    success: true,
    message: "Tenant router is mounted successfully",
  });
});

// Authentication required
router.use(authMiddleware);

// SUPER_ADMIN only
router.use(requireRoles("SUPER_ADMIN"));

// Tenant Master APIs
router.get("/", asyncHandler(tenantsController.list));
router.get("/:id", asyncHandler(tenantsController.getById));

router.post("/", asyncHandler(tenantsController.create));
router.put("/:id", asyncHandler(tenantsController.update));

router.patch("/:id/status", asyncHandler(tenantsController.updateStatus));

export default router;