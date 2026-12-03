
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { hashSessionToken, SESSION_COOKIE } from "@/lib/security";

export type CurrentUser = {
  id: string;
  tenantId: string;
  storeId: string | null;
  name: string;
  email: string;
  role: string;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;

    if (!token) {
      return null;
    }

    const result = await query<{
      id: string;
      full_name: string;
      email: string;
      role_name: string;
    }>(
      `SELECT
          u.user_id AS id,
          u.full_name,
          u.email,
          COALESCE(r.role_name, 'USER') AS role_name
       FROM connecthub_sessions s
       JOIN connecthub_users u ON u.user_id = s.user_id
       LEFT JOIN connecthub_roles r ON r.role_id = u.role_id
       WHERE s.token_hash = $1
         AND s.expires_at > NOW()
         AND u.is_active = TRUE
         AND u.is_locked = FALSE
       LIMIT 1`,
      [hashSessionToken(token)]
    );

    const user = result.rows[0];

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      tenantId: "",
      storeId: null,
      name: user.full_name,
      email: user.email,
      role: user.role_name,
    };
  } catch (error) {
    console.error(
      "Fortuna Connect Hub authentication error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return null;
  }
}
