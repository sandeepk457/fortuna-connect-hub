
import type { Request, Response } from "express";
import { authService } from "./auth.service.js";
import { verifyEmailConnection } from "./email.service.js";

export const authController = {
  // ADMIN: Generate invitation for an existing User Master account.
  async createInvitation(req: Request, res: Response) {
    const actor = req.currentUser;

    if (!actor?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const { userId } = req.body;

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({
        success: false,
        message: "A valid user ID is required.",
      });
    }

    const result = await authService.createInvitation(
      userId,
      actor.id
    );

    return res.status(201).json({
      success: true,
      message: result.message,
      data: {
        userId: result.userId,
        username: result.username,
        email: result.email,
        fullName: result.fullName,
        invitationToken: result.invitationToken,
        expiresAt: result.expiresAt,
        expiresInHours: result.expiresInHours,
      },
    });
  },

  // PUBLIC: Validate invitation token.
  async validateInvitation(req: Request, res: Response) {
    const token = req.params.token;

    if (typeof token !== "string" || !token.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid invitation token is required.",
      });
    }

    const result = await authService.validateInvitation(token);

    return res.status(200).json({
      success: true,
      message: "Invitation is valid.",
      data: result,
    });
  },

  // PUBLIC: Complete registration.
  async register(req: Request, res: Response) {
    const { token, password } = req.body;

    if (
      typeof token !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invitation token and password are required.",
      });
    }

    const result = await authService.completeRegistration({
      token,
      password,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      data: {
        userId: result.userId,
        username: result.username,
      },
    });
  },

    // ADMIN: Verify Gmail SMTP connection.
  async testEmailConnection(req: Request, res: Response) {
    await verifyEmailConnection();

    return res.status(200).json({
      success: true,
      message: "Gmail SMTP connection verified successfully.",
    });
  },

};
