
import {
  Pool,
  type QueryResult,
  type QueryResultRow,
} from "pg";

declare global {
  // eslint-disable-next-line no-var
  var fortunaConnectHubPool: Pool | undefined;
}

function getDatabaseConfig() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Set it in .env.local for local development or Vercel Environment Variables for production."
    );
  }

  const isManagedDatabase =
    /neon\.tech|render\.com/i.test(connectionString);

  return {
    connectionString,
    ssl: isManagedDatabase
      ? { rejectUnauthorized: true }
      : undefined,
  };
}

export function getPool(): Pool {
  if (!global.fortunaConnectHubPool) {
    const config = getDatabaseConfig();

    global.fortunaConnectHubPool = new Pool({
      ...config,
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
      allowExitOnIdle: true,
    });

    global.fortunaConnectHubPool.on("error", (error) => {
      console.error(
        "[Fortuna Connect Hub] Unexpected PostgreSQL pool error:",
        error.message
      );
    });
  }

  return global.fortunaConnectHubPool;
}

export async function query<
  T extends QueryResultRow = QueryResultRow
>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params as never[]);
}
