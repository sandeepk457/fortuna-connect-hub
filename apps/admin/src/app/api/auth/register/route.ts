
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getPool } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send a valid registration form." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Please send a valid registration form." },
      { status: 400 }
    );
  }

  const input = body as {
    email?: unknown;
    password?: unknown;
  };

  const email =
    typeof input.email === "string"
      ? input.email.trim().toLowerCase()
      : "";

  const password =
    typeof input.password === "string"
      ? input.password
      : "";

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid business email address." },
      { status: 400 }
    );
  }

  if (password.length < 8 || password.length > 200) {
    return NextResponse.json(
      { error: "Password must be between 8 and 200 characters." },
      { status: 400 }
    );
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Find and lock the User Master record
    const userResult = await client.query(
      `SELECT
          user_id,
          username,
          email,
          password_hash,
          is_active,
          is_locked
       FROM connecthub_users
       WHERE lower(email) = $1
       LIMIT 1
       FOR UPDATE`,
      [email]
    );

    const user = userResult.rows[0];

    // Email does not exist in User Master
    if (!user) {
      await client.query(
        `INSERT INTO connecthub_login_audit
          (username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4)`,
        [
          email,
          "REGISTER_FAILED",
          false,
          "Email not found in Connect Hub User Master",
        ]
      );

      await client.query("COMMIT");

      return NextResponse.json(
        {
          error:
            "Invalid User – This email is not registered in Connect Hub User Master. Please contact your administrator.",
        },
        { status: 403 }
      );
    }

    // Account inactive
    if (!user.is_active) {
      await client.query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          user.user_id,
          email,
          "REGISTER_FAILED",
          false,
          "Registration attempted for inactive account",
        ]
      );

      await client.query("COMMIT");

      return NextResponse.json(
        { error: "Your account is inactive. Contact your administrator." },
        { status: 403 }
      );
    }

    // Account locked
    if (user.is_locked) {
      await client.query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          user.user_id,
          email,
          "REGISTER_FAILED",
          false,
          "Registration attempted for locked account",
        ]
      );

      await client.query("COMMIT");

      return NextResponse.json(
        { error: "Your account is locked. Contact your administrator." },
        { status: 403 }
      );
    }

    // Account already registered
    if (user.password_hash && user.password_hash.trim() !== "") {
      await client.query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          user.user_id,
          email,
          "REGISTER_FAILED",
          false,
          "Registration attempted for an account with an existing password",
        ]
      );

      await client.query("COMMIT");

      return NextResponse.json(
        { error: "This account is already registered. Please login." },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Set password for the provisioned user
    await client.query(
      `UPDATE connecthub_users
       SET password_hash = $1,
           password_changed_at = NOW(),
           updated_at = NOW(),
           failed_login_attempts = 0
       WHERE user_id = $2`,
      [passwordHash, user.user_id]
    );

    // Registration audit
    await client.query(
      `INSERT INTO connecthub_login_audit
        (user_id, username, event_type, success, event_details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        user.user_id,
        email,
        "REGISTER_SUCCESS",
        true,
        "User completed initial password registration",
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        ok: true,
        message: "Registration completed successfully. You can now sign in.",
      },
      { status: 201 }
    );
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    console.error(
      "Fortuna Connect Hub registration error:",
      error instanceof Error ? error.message : "unknown error"
    );

    return NextResponse.json(
      { error: "Registration service is unavailable. Please try again later." },
      { status: 503 }
    );
  } finally {
    client.release();
  }
}
