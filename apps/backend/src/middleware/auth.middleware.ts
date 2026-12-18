
import type { Request, Response, NextFunction } from "express";
import { createHash } from "node:crypto";
import { pool } from "../config/database.js";
import { ApiError } from "../utils/ApiError.js";

const COOKIE_NAME =
  process.env.SESSION_COOKIE_NAME || "fortuna_connecthub_session";

function getCookieValue(req: Request, name: string): string | null {
  const cookieHeader = req.headers.cookie;

  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;

    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (key === name) {
      try {
        return decodeURIComponent(value);
      } catch {
        return null;
      }
    }
  }

  return null;
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const cookieToken = getCookieValue(req, COOKIE_NAME);

    const authorization = req.headers.authorization;

    const bearerToken =
      authorization?.startsWith("Bearer ")
        ? authorization.slice(7).trim()
        : null;

    const token = cookieToken || bearerToken;

    if (!token || token.length > 500) {
      throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const result = await pool.query(
      `SELECT
         u.user_id,
         u.tenant_id,
         u.username,
         u.email,
         u.full_name,
         u.role_id,
         r.role_name
       FROM connecthub_sessions s
       JOIN connecthub_users u ON u.user_id = s.user_id
       JOIN connecthub_roles r ON r.role_id = u.role_id
       WHERE s.token_hash = $1
         AND s.expires_at > NOW()
         AND u.is_active = TRUE
         AND u.is_locked = FALSE
       LIMIT 1`,
      [tokenHash]
    );

    const user = result.rows[0];

    if (!user) {
      throw new ApiError(
        401,
        "Session expired or invalid. Please sign in again.",
        "INVALID_SESSION"
      );
    }

    if (!user.tenant_id) {
      throw new ApiError(
        403,
        "User is not assigned to a tenant",
        "TENANT_NOT_ASSIGNED"
      );
    }

    req.currentUser = {
      id: user.user_id,
      tenantId: user.tenant_id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
      roleId: user.role_id,
      role: user.role_name,
    };

    next();
  } catch (error) {
    next(error);
  }
}
