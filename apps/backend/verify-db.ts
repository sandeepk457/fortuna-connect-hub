
import "dotenv/config";
import { pool } from "./src/config/database.js";

try {
  const result = await pool.query(`
    SELECT
      current_database() AS database_name,
      current_schema() AS schema_name,
      current_user AS database_user,
      NOW() AS server_time
  `);

  console.log("DATABASE IDENTITY:");
  console.table(result.rows);

  const tables = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = current_schema()
      AND table_name IN (
        'connecthub_users',
        'connecthub_roles',
        'connecthub_sessions',
        'connecthub_login_audit'
      )
    ORDER BY table_name
  `);

  console.log("CONNECT HUB TABLES:");
  console.table(tables.rows);
} catch (error) {
  console.error("Verification failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
