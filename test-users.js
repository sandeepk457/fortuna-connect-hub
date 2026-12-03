
require("dotenv").config({
  path: ".env.local",
  override: true,
});

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function checkUsers() {
  try {
    const result = await pool.query(`
      SELECT
        u.user_id,
        u.username,
        u.email,
        u.full_name,
        r.role_name,
        u.is_active,
        u.is_locked
      FROM connecthub_users u
      LEFT JOIN connecthub_roles r
        ON r.role_id = u.role_id
      ORDER BY u.created_at DESC
    `);

    console.log("TOTAL USERS:", result.rowCount);
    console.table(result.rows);
  } catch (error) {
    console.error("USER CHECK ERROR:", error.message);
  } finally {
    await pool.end();
  }
}

checkUsers();
