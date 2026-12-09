
import { Router } from "express";
import { usersController } from "./users.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { requireRoles } from "../../middleware/permission.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();

// All User Master routes require authentication
router.use(authMiddleware);

// Only authorized administrators can manage users
router.use(requireRoles("SUPER_ADMIN", "ADMIN"));

// Roles route
router.get("/roles", asyncHandler(usersController.listRoles));

// Users CRUD routes
router.get("/", asyncHandler(usersController.list));
router.get("/:id", asyncHandler(usersController.getById));

router.post("/", asyncHandler(usersController.create));
router.put("/:id", asyncHandler(usersController.update));

router.patch("/:id/status", asyncHandler(usersController.updateStatus));

router.delete("/:id", asyncHandler(usersController.delete));

export default router;


