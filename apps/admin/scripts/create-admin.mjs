
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import pg from "pg";

dotenv.config({
  path: "apps/admin/.env.local",
  override: true,
});

dotenv.config();

const { Pool } = pg;

const ADMIN_EMAIL = "sandeep@fortunaglobalsupplychain.com";

const REQUIRED = ["DATABASE_URL", "ADMIN_PASSWORD"];

const missing = REQUIRED.filter((key => {
  const value = process.env[key];
  return !value || (key === "ADMIN_PASSWORD" && value.startsWith("REPLACE_WITH_"));
}));

if (missing.length) {
  console.error(
    `Missing environment values: ${missing.join(", ")}. Check apps/admin/.env.local`
  );
  process.exit(1);
}

if (process.env.ADMIN_PASSWORD.length < 12) {
  console.error("ADMIN_PASSWORD must be at least 12 characters.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  ssl: /neon\.tech|render\.com/i.test(process.env.DATABASE_URL)
    ? { rejectUnauthorized: true }
    : undefined,
});

async function resetConnectHubSuperAdmin() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Find the verified existing Super Admin account
    const userResult = await client.query(
      `SELECT
          u.user_id,
          u.username,
          u.email,
          u.full_name,
          u.role_id,
          r.role_name
       FROM connecthub_users u
       JOIN connecthub_roles r
         ON r.role_id = u.role_id
       WHERE LOWER(u.email) = LOWER($1)
       FOR UPDATE OF u`,
      [ADMIN_EMAIL]
    );

    if (userResult.rowCount !== 1) {
      throw new Error(
        `Expected one existing Super Admin account. Found: ${userResult.rowCount}`
      );
    }

    const user = userResult.rows[0];

    // 2. Verify account role
    if (user.role_name !== "SUPER_ADMIN") {
      throw new Error(
        `Account role mismatch. Found ${user.role_name}, expected SUPER_ADMIN.`
      );
    }

    // 3. Generate bcrypt password hash
    const passwordHash = await bcrypt.hash(
      process.env.ADMIN_PASSWORD,
      12
    );

    // 4. Update existing Super Admin only
    await client.query(
      `UPDATE connecthub_users
       SET password_hash = $1,
           failed_login_attempts = 0,
           is_locked = FALSE,
           is_active = TRUE,
           updated_at = NOW()
       WHERE user_id = $2`,
      [passwordHash, user.user_id]
    );

    // 5. Clear old sessions for this account
    await client.query(
      `DELETE FROM connecthub_sessions
       WHERE user_id = $1`,
      [user.user_id]
    );

    await client.query("COMMIT");

    console.log("\n======================================");
    console.log("FORTUNA CONNECT HUB SUPER ADMIN");
    console.log("======================================");
    console.log("Status: SUCCESS");
    console.log("Name:", user.full_name);
    console.log("Username:", user.username);
    console.log("Email:", user.email);
    console.log("Role:", user.role_name);
    console.log("Account: ACTIVE");
    console.log("Account lock: CLEARED");
    console.log("Failed attempts: RESET");
    console.log("Password hash: UPDATED");
    console.log("Old sessions: CLEARED");
    console.log("======================================");
    console.log("You can now sign in with your new password.");
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("\nConnect Hub Super Admin reset failed:");
    console.error(error instanceof Error ? error.message : error);

    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

resetConnectHubSuperAdmin();
