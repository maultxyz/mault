import { sql } from "drizzle-orm";
import { isAuthError } from "own-auth";
import { db } from "../../db";
import { LOCAL_AUTH_INVITE_ONLY_SIGN_UP_ENV } from "../../lib/constants/auth";

export function authErrorResponse(err: unknown) {
  if (isAuthError(err)) {
    return { message: err.safeMessage, status: err.statusCode as 400 };
  }
  throw err;
}

export async function signUpIsRefusedWithoutInvitation(email: string): Promise<boolean> {
  if (process.env[LOCAL_AUTH_INVITE_ONLY_SIGN_UP_ENV] !== "true") return false;
  const result = await db.execute<{ needs_invitation: boolean }>(sql`
    SELECT EXISTS (SELECT 1 FROM own_auth_users)
      AND NOT EXISTS (
        SELECT 1 FROM own_auth_invitations
        WHERE lower(email) = lower(${email.trim()})
          AND status = 'pending'
          AND expires_at > now()
      ) AS needs_invitation
  `);
  return result.rows[0]?.needs_invitation === true;
}

export async function countOwnedOrganisations(userId: string): Promise<number> {
  const result = await db.execute<{ owned_count: number }>(sql`
    SELECT count(*)::int AS owned_count
    FROM own_auth_organisations
    WHERE owner_user_id = ${userId} AND disabled_at IS NULL
  `);
  return Number(result.rows[0]?.owned_count ?? 0);
}
