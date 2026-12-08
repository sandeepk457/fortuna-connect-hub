
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query, getPool } from "@/lib/db";
import { randomBytes } from "crypto";
import { hash } from "bcryptjs";

export const runtime = "nodejs";

// --------------------------------------------------
// COMMON HELPERS
// --------------------------------------------------

function isUserAdministrator(role) {
  return ["SUPER_ADMIN", "ADMIN"].includes(
    (role || "").toUpperCase()
  );
}

function jsonError(message, status) {
  return NextResponse.json(
    {
      success: false,
      error: message,
    },
    { status }
  );
}

// --------------------------------------------------
// GET - USER LIST, SEARCH, FILTERS, ROLES, PAGINATION
// --------------------------------------------------

export async function GET(request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return jsonError(
      "Please sign in to access User Master.",
      401
    );
  }

  if (!isUserAdministrator(currentUser.role)) {
    return jsonError(
      "You do not have permission to manage users.",
      403
    );
  }

  try {
    const params = request.nextUrl.searchParams;

    const search = (params.get("search") || "").trim();
    const status = (params.get("status") || "all").toLowerCase();
    const roleId = params.get("roleId");

    const page = Math.max(
      1,
      Number(params.get("page")) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, Number(params.get("limit")) || 10)
    );

    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];

    // Search by username, email or full name
    if (search) {
      values.push(`%${search}%`);

      conditions.push(
        `(u.username ILIKE $${values.length}
          OR u.email ILIKE $${values.length}
          OR COALESCE(u.full_name, '') ILIKE $${values.length})`
      );
    }

    // Account status filter
    if (status === "active") {
      conditions.push(
        "u.is_active = TRUE AND u.is_locked = FALSE"
      );
    } else if (status === "inactive") {
      conditions.push("u.is_active = FALSE");
    } else if (status === "locked") {
      conditions.push("u.is_locked = TRUE");
    }

    // Role filter
    if (roleId && /^\d+$/.test(roleId)) {
      values.push(Number(roleId));
      conditions.push(`u.role_id = $${values.length}`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    // Total user count
    const countResult = await query(
      `SELECT COUNT(*) AS total
       FROM connecthub_users u
       ${whereClause}`,
      values
    );

    const total = Number(
      countResult.rows[0]?.total || 0
    );

    // User list
    const usersResult = await query(
      `SELECT
          u.user_id,
          u.username,
          u.email,
          u.full_name,
          u.role_id,
          r.role_name,
          u.is_active,
          u.is_locked,
          u.failed_login_attempts,
          u.last_login,
          u.password_changed_at,
          u.created_at,
          u.updated_at
       FROM connecthub_users u
       INNER JOIN connecthub_roles r
         ON r.role_id = u.role_id
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    // Active roles for dropdowns
    const rolesResult = await query(
      `SELECT
          role_id,
          role_name,
          description
       FROM connecthub_roles
       WHERE is_active = TRUE
       ORDER BY role_id`
    );

    return NextResponse.json({
      success: true,
      users: usersResult.rows,
      roles: rolesResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(
      "User Master GET error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return jsonError(
      "Unable to load users. Please check the database connection.",
      503
    );
  }
}

// --------------------------------------------------
// POST - CREATE NEW USER
// --------------------------------------------------

export async function POST(request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return jsonError(
      "Please sign in to create users.",
      401
    );
  }

  if (!isUserAdministrator(currentUser.role)) {
    return jsonError(
      "You do not have permission to create users.",
      403
    );
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request body.", 400);
  }

  const fullName =
    typeof body.fullName === "string"
      ? body.fullName.trim()
      : "";

  const username =
    typeof body.username === "string"
      ? body.username.trim()
      : "";

  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const roleId = Number(body.roleId);

  // ----------------------------------------------
  // VALIDATION
  // ----------------------------------------------

  if (!fullName || fullName.length > 150) {
    return jsonError(
      "Enter a valid full name (maximum 150 characters).",
      400
    );
  }

  if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username)) {
    return jsonError(
      "Username must be 3–50 characters and contain only letters, numbers, dots, underscores or hyphens.",
      400
    );
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return jsonError(
      "Enter a valid email address.",
      400
    );
  }

  if (!Number.isInteger(roleId) || roleId < 1) {
    return jsonError(
      "Please select a valid user role.",
      400
    );
  }

  const client = await getPool().connect();

  try {
    await client.query("BEGIN");

    // --------------------------------------------
    // CHECK DUPLICATE USERNAME / EMAIL
    // --------------------------------------------

    const duplicateResult = await client.query(
      `SELECT user_id, username, email
       FROM connecthub_users
       WHERE LOWER(username) = LOWER($1)
          OR LOWER(email) = LOWER($2)
       LIMIT 1`,
      [username, email]
    );

    if (duplicateResult.rowCount && duplicateResult.rowCount > 0) {
      await client.query("ROLLBACK");

      const existing = duplicateResult.rows[0];

      const message =
        existing.username.toLowerCase() === username.toLowerCase()
          ? "This username is already registered."
          : "This email address is already registered.";

      return jsonError(message, 409);
    }

    // --------------------------------------------
    // VALIDATE ROLE
    // --------------------------------------------

    const roleResult = await client.query(
      `SELECT role_id, role_name
       FROM connecthub_roles
       WHERE role_id = $1
         AND is_active = TRUE`,
      [roleId]
    );

    if (!roleResult.rowCount) {
      await client.query("ROLLBACK");

      return jsonError(
        "Selected role is not available.",
        400
      );
    }

    const selectedRole = roleResult.rows[0].role_name;

    // Only SUPER_ADMIN can assign SUPER_ADMIN role
    if (
      selectedRole === "SUPER_ADMIN" &&
      currentUser.role.toUpperCase() !== "SUPER_ADMIN"
    ) {
      await client.query("ROLLBACK");

      return jsonError(
        "Only a SUPER_ADMIN can assign the SUPER_ADMIN role.",
        403
      );
    }

    // --------------------------------------------
    // GENERATE RANDOM TEMPORARY PASSWORD HASH
    // --------------------------------------------

    // No password is exposed to the administrator
    // or the new user. Account remains inactive.
    const temporarySecret = randomBytes(48).toString("hex");

    const passwordHash = await hash(
      temporarySecret,
      12
    );

    // --------------------------------------------
    // INSERT NEW USER
    // --------------------------------------------

    const createUserResult = await client.query(
      `INSERT INTO connecthub_users (
          username,
          email,
          full_name,
          password_hash,
          role_id,
          is_active,
          is_locked,
          failed_login_attempts,
          created_at,
          updated_at
       )
       VALUES ($1, $2, $3, $4, $5, FALSE, FALSE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING
          user_id,
          username,
          email,
          full_name,
          role_id,
          created_at`,
      [
        username,
        email,
        fullName,
        passwordHash,
        roleId,
      ]
    );

    const newUser = createUserResult.rows[0];

    // --------------------------------------------
    // AUDIT LOG
    // --------------------------------------------

    await client.query(
      `INSERT INTO connecthub_login_audit (
          user_id,
          username,
          event_type,
          success,
          event_details,
          created_at
       )
       VALUES ($1, $2, $3, TRUE, $4, CURRENT_TIMESTAMP)`,
      [
        newUser.user_id,
        newUser.username,
        "USER_CREATED",
        `User created by administrator ${currentUser.email}. Account pending activation.`,
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        message:
          "User created successfully. Account is inactive pending password activation.",
        user: {
          user_id: newUser.user_id,
          username: newUser.username,
          email: newUser.email,
          full_name: newUser.full_name,
          role_id: newUser.role_id,
          created_at: newUser.created_at,
          is_active: false,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);

    const dbError = error;

    if (dbError.code === "23505") {
      return jsonError(
        "Username or email address is already registered.",
        409
      );
    }

    console.error(
      "User Master POST error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return jsonError(
      "Unable to create user. Please check the database connection.",
      503
    );
  } finally {
    client.release();
  }
}
