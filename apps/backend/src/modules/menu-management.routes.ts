import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { requireRoles } from "../middleware/permission.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { menuManagementController } from "./menu-management.controller.js";

const router = Router();

router.use(authMiddleware);
router.use(requireRoles("SUPER_ADMIN", "ADMIN"));

router.get("/", asyncHandler(menuManagementController.list));
router.post("/", asyncHandler(menuManagementController.create));
router.put("/reorder", asyncHandler(menuManagementController.reorder));
router.put("/:id/permissions", asyncHandler(menuManagementController.updatePermissions));
router.put("/:id", asyncHandler(menuManagementController.update));
router.delete("/:id", asyncHandler(menuManagementController.remove));

export default router;
