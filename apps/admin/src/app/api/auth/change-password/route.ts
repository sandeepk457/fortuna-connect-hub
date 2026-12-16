
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import {
  hashSessionToken,
  SESSION_COOKIE,
} from "@/lib/security";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const currentPassword =
      typeof body?.currentPassword === "string"
        ? body.currentPassword
        : "";

    const newPassword =
      typeof body?.newPassword === "string"
        ? body.newPassword
        : "";

    const confirmPassword =
      typeof body?.confirmPassword === "string"
        ? body.confirmPassword
        : "";

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: "All password fields are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 12) {
      return NextResponse.json(
        { error: "New password must be at least 12 characters." },
        { status: 400 }
      );
    }

    if (newPassword.length > 200) {
      return NextResponse.json(
        { error: "Password is too long." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "New password and confirmation do not match." },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: "New password must be different from current password." },
        { status: 400 }
      );
    }

    // Validate session cookie
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    console.log("[CHANGE PASSWORD AUTH]", {
  cookieName: SESSION_COOKIE,
  cookiePresent: Boolean(token),
  requestUrl: request.url,
  host: request.headers.get("host"),
  forwardedHost: request.headers.get("x-forwarded-host"),
  forwardedProto: request.headers.get("x-forwarded-proto"),
  origin: request.headers.get("origin"),
});


    if (!token) {
  return NextResponse.json(
    {
      error: "Authentication required. Please sign in again.",
      diagnostic: {
        cookieName: SESSION_COOKIE,
        cookiePresent: false,
        requestHost: request.headers.get("host"),
        origin: request.headers.get("origin"),
      },
    },
    { status: 401 }
  );
}

    const sessionResult = await query<{
      session_id: string;
      user_id: string;
      username: string;
      email: string;
      password_hash: string;
    }>(
      `SELECT
          s.session_id,
          u.user_id,
          u.username,
          u.email,
          u.password_hash
       FROM connecthub_sessions s
       JOIN connecthub_users u ON u.user_id = s.user_id
       WHERE s.token_hash = $1
         AND s.expires_at > NOW()
         AND u.is_active = true
         AND u.is_locked = false
       LIMIT 1`,
      [hashSessionToken(token)]
    );

    const session = sessionResult.rows[0];

    if (!session) {
      return NextResponse.json(
        { error: "Session expired or invalid. Please sign in again." },
        { status: 401 }
      );
    }

    // Verify current password
    const currentPasswordValid = await bcrypt.compare(
      currentPassword,
      session.password_hash
    );

    if (!currentPasswordValid) {
      await query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          session.user_id,
          session.username,
          "PASSWORD_CHANGE_FAILED",
          false,
          "Incorrect current password",
        ]
      );

      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    // Update user password
    await query(
      `UPDATE connecthub_users
       SET password_hash = $1,
           password_changed_at = NOW(),
           failed_login_attempts = 0,
           updated_at = NOW()
       WHERE user_id = $2`,
      [newPasswordHash, session.user_id]
    );

    // Revoke all sessions for security
    await query(
      `DELETE FROM connecthub_sessions
       WHERE user_id = $1`,
      [session.user_id]
    );

    // Audit successful change
    await query(
      `INSERT INTO connecthub_login_audit
        (user_id, username, event_type, success, event_details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        session.user_id,
        session.username,
        "PASSWORD_CHANGED",
        true,
        "Password changed successfully; all sessions revoked",
      ]
    );

    const response = NextResponse.json({
      ok: true,
      message: "Password changed successfully. Please sign in again.",
    });

    // Clear session cookie
    response.cookies.set(SESSION_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(0),
    });

    return response;
  } catch (error) {
    console.error(
      "Fortuna Connect Hub change password error:",
      error instanceof Error ? error.message : "unknown error"
    );

    return NextResponse.json(
      { error: "Password change service is unavailable." },
      { status: 503 }
    );
  }
}
