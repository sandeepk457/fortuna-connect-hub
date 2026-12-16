
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import {
  createSessionToken,
  hashSessionToken,
  SESSION_COOKIE,
  SESSION_TTL_HOURS,
} from "@/lib/security";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send a valid sign-in form." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Please send a valid sign-in form." },
      { status: 400 }
    );
  }

  const input = body as { email?: unknown; password?: unknown };

  const email =
    typeof input.email === "string"
      ? input.email.trim().toLowerCase()
      : "";

  const password =
    typeof input.password === "string"
      ? input.password
      : "";

  if (
    !email ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    !password ||
    password.length > 200
  ) {
    return NextResponse.json(
      { error: "Enter a valid business email and password." },
      { status: 400 }
    );
  }

  try {
    const result = await query<{
      user_id: string;
      username: string;
      email: string;
      password_hash: string;
      full_name: string | null;
      role_id: number;
      role_name: string;
      is_active: boolean;
      is_locked: boolean;
      failed_login_attempts: number;
    }>(
      `SELECT
          u.user_id,
          u.username,
          u.email,
          u.password_hash,
          u.full_name,
          u.role_id,
          r.role_name,
          u.is_active,
          u.is_locked,
          u.failed_login_attempts
       FROM connecthub_users u
       JOIN connecthub_roles r
         ON r.role_id = u.role_id
       WHERE lower(u.email) = $1
       LIMIT 1`,
      [email]
    );

    const user = result.rows[0];

    // Generic error for unknown email
    if (!user) {
      await query(
        `INSERT INTO connecthub_login_audit
          (username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4)`,
        [email, "LOGIN_FAILED", false, "Invalid credentials"]
      );

      return NextResponse.json(
        { error: "Email or password is incorrect." },
        { status: 401 }
      );
    }

    // Account disabled
    if (!user.is_active) {
      await query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.user_id, email, "LOGIN_FAILED", false, "Inactive account"]
      );

      return NextResponse.json(
        { error: "Your account is inactive. Contact your administrator." },
        { status: 403 }
      );
    }

    // Account locked
    if (user.is_locked) {
      await query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.user_id, email, "LOGIN_FAILED", false, "Account locked"]
      );

      return NextResponse.json(
        { error: "Your account is locked. Contact your administrator." },
        { status: 403 }
      );
    }

    // Verify password
    const passwordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      const attempts = user.failed_login_attempts + 1;
      const shouldLock = attempts >= 5;

      await query(
        `UPDATE connecthub_users
         SET failed_login_attempts = $1,
             is_locked = $2,
             updated_at = NOW()
         WHERE user_id = $3`,
        [attempts, shouldLock, user.user_id]
      );

      await query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          user.user_id,
          email,
          "LOGIN_FAILED",
          false,
          shouldLock
            ? "Invalid password - account locked after 5 failed attempts"
            : `Invalid password - attempt ${attempts} of 5`,
        ]
      );

      return NextResponse.json(
        {
          error: shouldLock
            ? "Account locked after 5 failed attempts. Contact your administrator."
            : "Email or password is incorrect.",
        },
        { status: 401 }
      );
    }

    // Successful login - reset failed attempts
    await query(
      `UPDATE connecthub_users
       SET failed_login_attempts = 0,
           last_login = NOW(),
           updated_at = NOW()
       WHERE user_id = $1`,
      [user.user_id]
    );

    // Create session
    const token = createSessionToken();

    const expiresAt = new Date(
      Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000
    );

    await query(
      `INSERT INTO connecthub_sessions
        (user_id, token_hash, expires_at, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        user.user_id,
        hashSessionToken(token),
        expiresAt,
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        request.headers.get("user-agent") ?? null,
      ]
    );

    // Audit successful login
    await query(
      `INSERT INTO connecthub_login_audit
        (user_id, username, event_type, success, ip_address, user_agent, event_details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        user.user_id,
        email,
        "LOGIN_SUCCESS",
        true,
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        request.headers.get("user-agent") ?? null,
        `Successful login - Role: ${user.role_name}`,
      ]
    );

    // Response
    const response = NextResponse.json({
      ok: true,
      user: {
        user_id: user.user_id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role_id: user.role_id,
        role_name: user.role_name,
      },
    });


    console.log("[LOGIN SESSION COOKIE]", {
  cookieName: SESSION_COOKIE,
  nodeEnv: process.env.NODE_ENV,
  secure:
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim() === "https",
});

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure:
  request.nextUrl.protocol === "https:" ||
  request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim() === "https",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });

    return response;
    } catch (error) {
    console.error("========== CONNECT HUB LOGIN ERROR ==========");

    if (error instanceof Error) {
      console.error("Error Name:", error.name);
      console.error("Error Message:", error.message);

      const dbError = error as Error & {
        code?: string;
        detail?: string;
        hint?: string;
      };

      if (dbError.code) {
        console.error("Error Code:", dbError.code);
      }

      if (dbError.detail) {
        console.error("Error Detail:", dbError.detail);
      }

      if (dbError.hint) {
        console.error("Error Hint:", dbError.hint);
      }
    } else {
      console.error(error);
    }

    console.error("==========================================");

    return NextResponse.json(
      {
        error: "Sign-in service is unavailable. Check the database configuration.",
      },
      { status: 503 }
    );
  }
}
