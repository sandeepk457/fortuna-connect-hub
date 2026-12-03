import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is missing. Copy .env.example to .env.local and configure your separate Star Gate database first.");
  process.exit(1);
}
const here = path.dirname(fileURLToPath(import.meta.url));
const sql = await readFile(path.join(here, "..", "database", "0001_foundation.sql"), "utf8");
const pool = new Pool({ connectionString: databaseUrl, max: 1, ssl: /neon\.tech|render\.com/i.test(databaseUrl) ? { rejectUnauthorized: true } : undefined });
try {
  await pool.query(sql);
  console.log("Star Gate POS schema 0001 applied successfully.");
} catch (error) {
  console.error("Migration failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
