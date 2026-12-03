require("dotenv").config({ path: ".env.local" });
const { Client } = require("pg");

const client = new Client({
  connectionString: process.env.DATABASE_URL
});

async function check() {
  try {
    await client.connect();

    const result = await client.query(`
      SELECT table_name, column_name, data_type
      FROM information_schema.columns
      WHERE table_name IN (
        'connecthub_users',
        'connecthub_roles',
        'connecthub_sessions',
        'connecthub_login_audit'
      )
      ORDER BY table_name, ordinal_position
    `);

    console.table(result.rows);
  } catch (error) {
    console.log("DB ERROR:", error.message);
  } finally {
    await client.end().catch(() => {});
  }
}

check();
