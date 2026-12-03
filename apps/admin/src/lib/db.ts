import { Pool, type QueryResult, type QueryResultRow } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var starGatePool: Pool | undefined;
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured. Create .env.local for the Fortuna Connect Hub database.");
  }

  if (!global.starGatePool) {
    const isManagedTls = /neon\.tech|render\.com/i.test(connectionString);
    global.starGatePool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
      ssl: isManagedTls ? { rejectUnauthorized: true } : undefined,
    });
  }
  return global.starGatePool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params as never[]);
}
