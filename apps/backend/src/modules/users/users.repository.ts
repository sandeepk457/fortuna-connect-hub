
import { pool } from "../../config/database.js";

export interface UserRecord {
  user_id: string;
  username: string;
  email: string;
  full_name: string | null;
  role_id: number;
  role_name: string;
  is_active: boolean;
  is_locked: boolean;
  failed_login_attempts: number;
  last_login: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface RoleRecord {
  role_id: number;
  role_name: string;
  description: string | null;
}

export type UserStatusFilter = "all" | "active" | "inactive" | "locked";

export interface UserListFilters {
  status?: UserStatusFilter;
  roleId?: number | null;
}

const USER_SELECT = `
  SELECT
    u.user_id,
    u.username,
    u.email,
    u.full_name,
    u.role_id,
    r.role_name,
    u.is_active,
    u.is_locked,
    u.failed_login_attempts,
    u.last_login,
    u.created_at,
    u.updated_at
  FROM connecthub_users u
  JOIN connecthub_roles r ON r.role_id = u.role_id
`;

export const usersRepository = {
  // GET: Retrieve users with search, filters and pagination
  async findAll(
    search: string,
    limit: number,
    offset: number,
    filters: UserListFilters = {}
  ) {
    const normalizedSearch = search.trim();
    const status = filters.status ?? "all";
    const roleId = filters.roleId ?? null;

    const whereClause = `
      WHERE (
        $1 = ''
        OR u.username ILIKE '%' || $1 || '%'
        OR u.email ILIKE '%' || $1 || '%'
        OR COALESCE(u.full_name, '') ILIKE '%' || $1 || '%'
      )
      AND (
        $2::text = 'all'
        OR ($2::text = 'active' AND u.is_active = TRUE AND u.is_locked = FALSE)
        OR ($2::text = 'inactive' AND u.is_active = FALSE AND u.is_locked = FALSE)
        OR ($2::text = 'locked' AND u.is_locked = TRUE)
      )
      AND (
        $3::integer IS NULL
        OR u.role_id = $3
      )
    `;

    const result = await pool.query<UserRecord>(
      `${USER_SELECT}
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $4 OFFSET $5`,
      [normalizedSearch, status, roleId, limit, offset]
    );

    // IMPORTANT: Count query uses exactly the same filters.
    const count = await pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total
       FROM connecthub_users u
       ${whereClause}`,
      [normalizedSearch, status, roleId]
    );

    return {
      users: result.rows,
      total: Number(count.rows[0]?.total ?? 0),
    };
  },

  // GET: Retrieve all active roles
  async findAllRoles() {
    const result = await pool.query<RoleRecord>(
      `SELECT
         role_id,
         role_name,
         description
       FROM public.connecthub_roles
       WHERE is_active = TRUE
       ORDER BY role_id ASC`
    );

    return result.rows;
  },

  // GET: Retrieve user by ID
  async findById(id: string) {
    const result = await pool.query<UserRecord>(
      `${USER_SELECT}
       WHERE u.user_id = $1
       LIMIT 1`,
      [id]
    );

    return result.rows[0] ?? null;
  },

  // Check duplicate email
   
  // Find user by email (used for duplicate checks and password recovery)
  async findByEmail(email: string) {
    const result = await pool.query<{
      user_id: string;
      username: string;
      email: string;
      full_name: string | null;
      is_active: boolean;
      is_locked: boolean;
    }>(
      `SELECT
         user_id,
         username,
         email,
         full_name,
         is_active,
         is_locked
       FROM connecthub_users
       WHERE LOWER(TRIM(email)) = LOWER(TRIM($1))
       LIMIT 1`,
      [email]
    );

    return result.rows[0] ?? null;
  },


  // Check duplicate username
  async findByUsername(username: string) {
    const result = await pool.query(
      `SELECT user_id
       FROM connecthub_users
       WHERE LOWER(username) = LOWER($1)
       LIMIT 1`,
      [username]
    );

    return result.rows[0] ?? null;
  },

  // Check whether an active role exists
  async roleExists(roleId: number) {
    const result = await pool.query(
      `SELECT role_id
       FROM public.connecthub_roles
       WHERE role_id = $1
         AND is_active = TRUE
       LIMIT 1`,
      [roleId]
    );

    return result.rowCount !== null && result.rowCount > 0;
  },

  // CREATE: New user
  async create(data: {
    username: string;
    email: string;
    fullName: string;
    roleId: number;
    passwordHash: string;
    createdBy: string;
  }) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `INSERT INTO connecthub_users
          (
            username,
            email,
            full_name,
            role_id,
            password_hash,
            is_active,
            is_locked,
            failed_login_attempts,
            created_at,
            updated_at
          )
         VALUES ($1, $2, $3, $4, $5, FALSE, FALSE, 0, NOW(), NOW())
         RETURNING user_id`,
        [
          data.username,
          data.email,
          data.fullName,
          data.roleId,
          data.passwordHash,
        ]
      );

      const userId = result.rows[0].user_id;

      await client.query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, TRUE, $4)`,
        [
          userId,
          data.username,
          "USER_CREATED",
          `User created by administrator ${data.createdBy}`,
        ]
      );

      await client.query("COMMIT");

      return userId;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  // UPDATE: User details
  async update(
    id: string,
    data: {
      username: string;
      email: string;
      fullName: string;
      roleId: number;
    },
    actorId: string
  ): Promise<UserRecord | null> {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `UPDATE connecthub_users
         SET username = $1,
             email = $2,
             full_name = $3,
             role_id = $4,
             updated_at = NOW()
         WHERE user_id = $5
         RETURNING user_id, username`,
        [data.username, data.email, data.fullName, data.roleId, id]
      );

      if (result.rows.length === 0) {
        await client.query("COMMIT");
        return null;
      }

      await client.query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, 'USER_UPDATED', TRUE, $3)`,
        [id, result.rows[0].username, `Updated by ${actorId}`]
      );

      // Fetch complete updated user inside the same transaction.
      const updatedUserResult = await client.query<UserRecord>(
        `${USER_SELECT}
         WHERE u.user_id = $1
         LIMIT 1`,
        [id]
      );

      await client.query("COMMIT");

      return updatedUserResult.rows[0] ?? null;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  // UPDATE: Activate or deactivate user
  async setStatus(
    id: string,
    active: boolean,
    actorId: string
  ): Promise<UserRecord | null> {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `UPDATE connecthub_users
         SET is_active = $1,
             updated_at = NOW()
         WHERE user_id = $2
         RETURNING user_id, username`,
        [active, id]
      );

      if (result.rows.length === 0) {
        await client.query("COMMIT");
        return null;
      }

      await client.query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, $3, TRUE, $4)`,
        [
          id,
          result.rows[0].username,
          active ? "USER_ACTIVATED" : "USER_DEACTIVATED",
          `Status changed by ${actorId}`,
        ]
      );

      // Fetch complete updated user inside the same transaction.
      const updatedUserResult = await client.query<UserRecord>(
        `${USER_SELECT}
         WHERE u.user_id = $1
         LIMIT 1`,
        [id]
      );

      await client.query("COMMIT");

      return updatedUserResult.rows[0] ?? null;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
};
