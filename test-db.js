
require("dotenv").config({
  path: ".env.local",
  override: true,
});

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function testDatabase() {
  try {
    const result = await pool.query(
      "SELECT current_database() AS db, current_user AS usr"
    );

    console.log("DATABASE CONNECTION: OK");
    console.log(result.rows[0]);

    const tables = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN (
        'connecthub_users',
        'connecthub_roles',
        'connecthub_sessions',
        'connecthub_login_audit'
      )
      ORDER BY table_name
    `);

    console.log("\nCONNECT HUB TABLES:");
    console.table(tables.rows);
  } catch (error) {
    console.error("DATABASE ERROR:", error.message);
  } finally {
    await pool.end();
  }
}

testDatabase();
