
require("dotenv").config({
  path: ".env.local",
  override: true,
});

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function testAuth() {
  try {
    const result = await pool.query(`
      SELECT
        u.user_id,
        u.username,
        u.email,
        u.full_name,
        r.role_name,
        u.is_active,
        u.is_locked,
        u.failed_login_attempts
      FROM connecthub_users u
      JOIN connecthub_roles r
        ON r.role_id = u.role_id
      WHERE lower(u.email) = lower($1)
    `, ["admin@fortunaglobalsupplychain.com"]);

    console.log("SUPER ADMIN CHECK:");
    console.table(result.rows);

    const sessionCheck = await pool.query(`
      SELECT COUNT(*) AS active_sessions
      FROM connecthub_sessions
      WHERE expires_at > NOW()
    `);

    console.log("ACTIVE SESSION COUNT:");
    console.table(sessionCheck.rows);
  } catch (error) {
    console.error("AUTH DATABASE ERROR:", error.message);
  } finally {
    await pool.end();
  }
}

testAuth();
