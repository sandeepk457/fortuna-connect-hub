
import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import {
  sendInvitationEmail,
  sendPasswordResetEmail,
} from "./email.service.js";
import { env } from "../../config/env.js";

import { authRepository } from "./auth.repository.js";
import { usersRepository } from "../users/users.repository.js";

const INVITATION_EXPIRY_HOURS = 48;
const PASSWORD_RESET_EXPIRY_MINUTES = 30;
const BCRYPT_ROUNDS = 12;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function normalizeToken(token: string): string {
  return token.trim();
}

export const authService = {
  // ADMIN: Generate an invitation for an existing inactive user.
  async createInvitation(userId: string, createdBy: string) {
    if (!userId || !createdBy) {
      throw new Error("User ID and administrator ID are required.");
    }

    const user = await usersRepository.findById(userId);

    if (!user) {
      throw new Error("User not found.");
    }

    if (user.is_active) {
      throw new Error("This user account is already active.");
    }

    if (user.is_locked) {
      throw new Error("This user account is locked.");
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);

    const expiresAt = new Date(
      Date.now() + INVITATION_EXPIRY_HOURS * 60 * 60 * 1000
    );

    await authRepository.createInvitation({
      userId,
      tokenHash,
      expiresAt,
      createdBy,
    });

    const appUrl = env.APP_URL.replace(/\/+$/, "");
    const invitationLink = `${appUrl}/register?token=${encodeURIComponent(token)}`;

    await sendInvitationEmail({
      email: user.email,
      fullName: user.full_name || user.username,
      invitationLink,
      expiresInHours: INVITATION_EXPIRY_HOURS,
    });

    return {
      userId: user.user_id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
      invitationToken: token,
      expiresAt,
      expiresInHours: INVITATION_EXPIRY_HOURS,
      message: "Invitation generated and email sent successfully.",
    };
  },

  // PUBLIC: Validate an invitation.
  async validateInvitation(token: string) {
    if (!token || typeof token !== "string") {
      throw new Error("A valid invitation token is required.");
    }

    const normalizedToken = normalizeToken(token);
    const tokenHash = hashToken(normalizedToken);

    const invitation =
      await authRepository.findValidInvitation(tokenHash);

    if (!invitation) {
      throw new Error(
        "This invitation is invalid, expired, revoked, or already used."
      );
    }

    return {
      valid: true,
      email: invitation.email,
      username: invitation.username,
      fullName: invitation.full_name,
      role: invitation.role_name,
      expiresAt: invitation.expires_at,
    };
  },

  // PUBLIC: Complete registration.
  async completeRegistration(data: {
    token: string;
    password: string;
  }) {
    const token = normalizeToken(data.token ?? "");
    const password = data.password;

    if (!token) {
      throw new Error("Invitation token is required.");
    }

    if (!password || typeof password !== "string") {
      throw new Error("Password is required.");
    }

    if (password.length < 8 || password.length > 72) {
      throw new Error("Password must contain between 8 and 72 characters.");
    }

    const tokenHash = hashToken(token);

    const invitation =
      await authRepository.findValidInvitation(tokenHash);

    if (!invitation) {
      throw new Error(
        "This invitation is invalid, expired, revoked, or already used."
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const registeredUser = await authRepository.completeInvitation({
      tokenHash,
      passwordHash,
    });

    if (!registeredUser) {
      throw new Error(
        "Registration could not be completed. The invitation may have expired or already been used."
      );
    }

    return {
      userId: registeredUser.userId,
      username: registeredUser.username,
      message: "Registration completed successfully. You can now log in.",
    };
  },

  // PUBLIC: Request password reset.
  async requestPasswordReset(email: string) {
    if (!email || typeof email !== "string") {
      throw new Error("Email is required.");
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Use the existing user lookup method.
    const user = await usersRepository.findByEmail(normalizedEmail);

    // Do not disclose whether an account exists.
    if (!user || !user.is_active || user.is_locked) {
      return {
        message:
          "If an account exists for that email, a password reset link has been sent.",
      };
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);

    const expiresAt = new Date(
      Date.now() + PASSWORD_RESET_EXPIRY_MINUTES * 60 * 1000
    );

    await authRepository.createPasswordReset({
      userId: user.user_id,
      tokenHash,
      expiresAt,
    });

    const appUrl = env.APP_URL.replace(/\/+$/, "");
    const resetLink = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;

    await sendPasswordResetEmail({
      email: user.email,
      fullName: user.full_name || user.username,
      resetLink,
      expiresInMinutes: PASSWORD_RESET_EXPIRY_MINUTES,
    });

    return {
      message:
        "If an account exists for that email, a password reset link has been sent.",
    };
  },

  // PUBLIC: Validate reset token.
  async validatePasswordReset(token: string) {
    if (!token || typeof token !== "string") {
      throw new Error("A valid password reset token is required.");
    }

    const tokenHash = hashToken(normalizeToken(token));

    const reset =
      await authRepository.findValidPasswordReset(tokenHash);

    if (!reset) {
      throw new Error("This password reset link is invalid or expired.");
    }

    return {
      valid: true,
      email: reset.email,
      username: reset.username,
    };
  },

  // PUBLIC: Complete password reset.
  async completePasswordReset(data: {
    token: string;
    password: string;
  }) {
    const token = normalizeToken(data.token ?? "");
    const password = data.password;

    if (!token) {
      throw new Error("Password reset token is required.");
    }

    if (!password || typeof password !== "string") {
      throw new Error("Password is required.");
    }

    if (password.length < 8 || password.length > 72) {
      throw new Error("Password must contain between 8 and 72 characters.");
    }

    const tokenHash = hashToken(token);

    const reset =
      await authRepository.findValidPasswordReset(tokenHash);

    if (!reset) {
      throw new Error("This password reset link is invalid or expired.");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const result = await authRepository.completePasswordReset({
      tokenHash,
      passwordHash,
    });

    if (!result) {
      throw new Error(
        "Password reset could not be completed. The link may have expired or already been used."
      );
    }

    return {
      userId: result.userId,
      username: result.username,
      message: "Password reset successfully. You can now log in.",
    };
  },
};
