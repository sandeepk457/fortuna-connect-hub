
import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { sendInvitationEmail } from "./email.service.js";
import { env } from "../../config/env.js";

import { authRepository } from "./auth.repository.js";
import { usersRepository } from "../users/users.repository.js";

const INVITATION_EXPIRY_HOURS = 48;
const BCRYPT_ROUNDS = 12;

function hashInvitationToken(token: string): string {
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

    // Generate a cryptographically secure one-time token.
    const token = randomBytes(32).toString("hex");
    const tokenHash = hashInvitationToken(token);

    const expiresAt = new Date(
      Date.now() + INVITATION_EXPIRY_HOURS * 60 * 60 * 1000
    );

    await authRepository.createInvitation({
      userId,
      tokenHash,
      expiresAt,
      createdBy,
    });

    // Build the registration URL.
const appUrl = env.APP_URL.replace(/\/+$/, "");

const invitationLink = `${appUrl}/register?token=${encodeURIComponent(token)}`;

// Send invitation email to the pre-created user's email.
await sendInvitationEmail({
  email: user.email,
  fullName: user.full_name || user.username,
  invitationLink,
  expiresInHours: INVITATION_EXPIRY_HOURS,
});



    // Return the raw token only to the authorized admin.
    // Store only its hash in the database.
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

  // PUBLIC: Validate an invitation before showing registration form.
  async validateInvitation(token: string) {
    if (!token || typeof token !== "string") {
      throw new Error("A valid invitation token is required.");
    }

    const normalizedToken = normalizeToken(token);
    const tokenHash = hashInvitationToken(normalizedToken);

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

  // PUBLIC: Complete registration using a valid invitation.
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

    if (password.length < 8) {
      throw new Error("Password must contain at least 8 characters.");
    }

    if (password.length > 72) {
      throw new Error("Password must not exceed 72 characters.");
    }

    const tokenHash = hashInvitationToken(token);

    // Check invitation before doing the password hashing work.
    const invitation =
      await authRepository.findValidInvitation(tokenHash);

    if (!invitation) {
      throw new Error(
        "This invitation is invalid, expired, revoked, or already used."
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Repository rechecks and locks the invitation in a transaction.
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
};
