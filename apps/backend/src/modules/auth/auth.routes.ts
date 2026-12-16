
import { Router } from "express";
import { authController } from "./auth.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { requireRoles } from "../../middleware/permission.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const authRoutes = Router();

// ADMIN: Generate invitation for an existing user.
authRoutes.post(
  "/invitations",
  authMiddleware,
  requireRoles("SUPER_ADMIN", "ADMIN"),
  asyncHandler(authController.createInvitation)
);

// PUBLIC: Validate invitation token.
authRoutes.get(
  "/invitations/validate/:token",
  asyncHandler(authController.validateInvitation)
);

// PUBLIC: Complete registration.
authRoutes.post(
  "/register",
  asyncHandler(authController.register)
);

// PUBLIC: Request password reset email.
authRoutes.post(
  "/forgot-password",
  asyncHandler(authController.forgotPassword)
);

// PUBLIC: Validate password reset token.
authRoutes.get(
  "/reset-password/validate/:token",
  asyncHandler(authController.validatePasswordReset)
);

// PUBLIC: Complete password reset.
authRoutes.post(
  "/reset-password",
  asyncHandler(authController.resetPassword)
);

// ADMIN: Test email connection.
authRoutes.get(
  "/test-email",
  authMiddleware,
  requireRoles("SUPER_ADMIN", "ADMIN"),
  asyncHandler(authController.testEmailConnection)
);
