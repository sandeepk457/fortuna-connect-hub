
import { pool } from "../../config/database.js";

export interface InvitationUserRecord {
  user_id: string;
  username: string;
  email: string;
  full_name: string | null;
  role_id: number;
  role_name: string;
}

export interface InvitationRecord {
  invitation_id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  used_at: Date | null;
  revoked_at: Date | null;
  created_by: string;
}

export const authRepository = {
  // CREATE: Save a new invitation.
  // Previous unused invitations for this user are revoked.
  async createInvitation(data: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    createdBy: string;
  }) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      await client.query(
        `UPDATE connecthub_user_invitations
         SET revoked_at = NOW()
         WHERE user_id = $1
           AND used_at IS NULL
           AND revoked_at IS NULL`,
        [data.userId]
      );

      const result = await client.query<InvitationRecord>(
        `INSERT INTO connecthub_user_invitations
          (user_id, token_hash, expires_at, created_by)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [
          data.userId,
          data.tokenHash,
          data.expiresAt,
          data.createdBy,
        ]
      );

      await client.query("COMMIT");

      return result.rows[0];
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  // FIND: Validate an invitation token.
  async findValidInvitation(tokenHash: string) {
    const result = await pool.query<
      InvitationRecord & InvitationUserRecord
    >(
      `SELECT
         i.invitation_id,
         i.user_id,
         i.token_hash,
         i.expires_at,
         i.used_at,
         i.revoked_at,
         i.created_by,
         u.username,
         u.email,
         u.full_name,
         u.role_id,
         r.role_name
       FROM connecthub_user_invitations i
       JOIN connecthub_users u
         ON u.user_id = i.user_id
       JOIN connecthub_roles r
         ON r.role_id = u.role_id
       WHERE i.token_hash = $1
         AND i.used_at IS NULL
         AND i.revoked_at IS NULL
         AND i.expires_at > NOW()
         AND u.is_active = FALSE
         AND u.is_locked = FALSE
       LIMIT 1`,
      [tokenHash]
    );

    return result.rows[0] ?? null;
  },

  // COMPLETE: Set password and activate the invited user.
  // The invitation can only be used once.
  async completeInvitation(data: {
    tokenHash: string;
    passwordHash: string;
  }) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const invitationResult = await client.query<InvitationRecord>(
        `SELECT *
         FROM connecthub_user_invitations
         WHERE token_hash = $1
           AND used_at IS NULL
           AND revoked_at IS NULL
           AND expires_at > NOW()
         FOR UPDATE`,
        [data.tokenHash]
      );

      const invitation = invitationResult.rows[0];

      if (!invitation) {
        await client.query("ROLLBACK");
        return null;
      }

      const userResult = await client.query<{
        user_id: string;
        username: string;
        is_active: boolean;
        is_locked: boolean;
      }>(
        `SELECT user_id, username, is_active, is_locked
         FROM connecthub_users
         WHERE user_id = $1
         FOR UPDATE`,
        [invitation.user_id]
      );

      const user = userResult.rows[0];

      if (!user || user.is_active || user.is_locked) {
        await client.query("ROLLBACK");
        return null;
      }

      await client.query(
        `UPDATE connecthub_users
         SET password_hash = $1,
             is_active = TRUE,
             password_changed_at = NOW(),
             failed_login_attempts = 0,
             updated_at = NOW()
         WHERE user_id = $2`,
        [data.passwordHash, invitation.user_id]
      );

      await client.query(
        `UPDATE connecthub_user_invitations
         SET used_at = NOW()
         WHERE invitation_id = $1`,
        [invitation.invitation_id]
      );

      await client.query(
        `INSERT INTO connecthub_login_audit
          (user_id, username, event_type, success, event_details)
         VALUES ($1, $2, 'USER_REGISTERED', TRUE, $3)`,
        [
          user.user_id,
          user.username,
          "User completed registration using an invitation.",
        ]
      );

      await client.query("COMMIT");

      return {
        userId: user.user_id,
        username: user.username,
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
};
