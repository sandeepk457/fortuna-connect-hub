import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL || undefined,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

export async function checkDatabaseConnection() {
  console.log("[DB DEBUG]", {
  configured: Boolean(env.DATABASE_URL),
  length: env.DATABASE_URL?.length ?? 0,
});
  if (!env.DATABASE_URL) {
    return {
      configured: false,
      connected: false,
      message: "DATABASE_URL is not configured",
    };
  }

  const result = await pool.query("SELECT NOW() AS server_time");

  return {
    configured: true,
    connected: true,
    serverTime: result.rows[0].server_time,
  };
}
