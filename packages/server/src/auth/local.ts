import { randomUUID } from "node:crypto";
import type { AdminUserSummary, OrgRole } from "@magic-vault/shared";
import { eq, sql } from "drizzle-orm";
import { isAuthError } from "own-auth";
import { db, singleStatementDb } from "../db";
import { platformUserRoles } from "../db/schema";
import { verifyLocalTokenThroughCache } from "./local-token-cache";
import { getOwnAuth } from "./own-auth-instance";
import { localAuthRateLimitContextStorage } from "./own-auth-rate-limits";
import { APP_SESSION_LIFETIME_YEARS, APP_SESSION_RENEW_WHEN_YEARS_LEFT } from "../lib/constants/auth";
import type { AuthProvider } from "../lib/interfaces/auth";
import { textArraySql } from "../lib/sql-arrays";

async function verifyLocalToken(token: string): Promise<{ sub: string } | null> {
  if (token.startsWith("oa_")) {
    try {
      const verified = await getOwnAuth().verifyApiKey(token);
      return verified.user ? { sub: verified.user.id } : null;
    } catch {
      return null;
    }
  }
  const session = await getOwnAuth().getCurrentSession(token);
  return session ? { sub: session.user.id } : null;
}

export const localAuthProvider: AuthProvider = {
  verifyToken(token) {
    return verifyLocalTokenThroughCache(token, verifyLocalToken);
  },

  async keepAppSessionSignedIn(userId, sessionToken) {
    const current = await getOwnAuth().getCurrentSession(sessionToken);
    if (current?.user.id !== userId) return;
    await db.execute(sql`
      UPDATE own_auth_sessions
      SET expires_at = now() + make_interval(years => ${APP_SESSION_LIFETIME_YEARS}::int)
      WHERE id = ${current.session.id}
        AND expires_at < now() + make_interval(years => ${APP_SESSION_RENEW_WHEN_YEARS_LEFT}::int)
    `);
  },

  async isCurrentPassword({ userId, email, password, clientAddress }) {
    try {
      const result = await localAuthRateLimitContextStorage.run({ clientAddress }, () =>
        getOwnAuth().signInEmailPassword({ email, password }),
      );
      if (result.status === "mfa_required") return false;
      await getOwnAuth().signOut(result.sessionToken);
      return result.user.id === userId;
    } catch (error) {
      if (isAuthError(error)) return false;
      throw error;
    }
  },

  async getUserRole(userId) {
    const [row] = await db
      .select({ role: platformUserRoles.role })
      .from(platformUserRoles)
      .where(eq(platformUserRoles.userId, userId))
      .limit(1);
    return row?.role ?? "user";
  },

  async resolveOrgMembership(userId, orgId) {
    try {
      const member = await getOwnAuth().getMember({
        organisationId: orgId,
        userId,
        actorUserId: userId,
      });
      if (member.status !== "active") return null;
      return { role: member.role as OrgRole };
    } catch (error) {
      if (isAuthError(error)) return null;
      throw error;
    }
  },

  async getUserContact(userId) {
    try {
      const result = await singleStatementDb.execute<{
        name: string | null;
        email: string | null;
      }>(sql`SELECT name, email FROM own_auth_users WHERE id = ${userId} LIMIT 1`);
      return result.rows[0] ?? { name: null, email: null };
    } catch {
      return { name: null, email: null };
    }
  },

  async getUserDisplayName(userId) {
    try {
      const result = await singleStatementDb.execute<{
        name: string | null;
        email: string | null;
      }>(sql`SELECT name, email FROM own_auth_users WHERE id = ${userId} LIMIT 1`);
      const row = result.rows[0];
      return row?.name ?? row?.email?.split("@")[0] ?? "Unknown";
    } catch {
      return "Unknown";
    }
  },

  async searchUsers(query, limit) {
    const pattern = `%${query}%`;
    const rows = await db.execute<{
      id: string;
      name: string | null;
      email: string;
      role: string;
      orgs: AdminUserSummary["orgs"];
    }>(
      query
        ? sql`
            SELECT u.id, u.name, u.email, COALESCE(r.role, 'user') AS role,
              COALESCE(
                json_agg(json_build_object('id', o.id, 'name', o.name, 'role', m.role))
                  FILTER (WHERE o.id IS NOT NULL),
                '[]'
              ) AS orgs
            FROM own_auth_users u
            LEFT JOIN platform_user_roles r ON r.user_id = u.id
            LEFT JOIN own_auth_organisation_members m
              ON m.user_id = u.id AND m.status = 'active'
            LEFT JOIN own_auth_organisations o ON o.id = m.organisation_id
            WHERE u.name ILIKE ${pattern} OR u.email ILIKE ${pattern}
              OR EXISTS (
                SELECT 1
                FROM own_auth_organisation_members om
                JOIN own_auth_organisations oo ON oo.id = om.organisation_id
                WHERE om.user_id = u.id
                  AND om.status = 'active'
                  AND oo.name ILIKE ${pattern}
              )
            GROUP BY u.id, u.name, u.email, r.role
            ORDER BY u.email
            LIMIT ${limit}
          `
        : sql`
            SELECT u.id, u.name, u.email, COALESCE(r.role, 'user') AS role,
              COALESCE(
                json_agg(json_build_object('id', o.id, 'name', o.name, 'role', m.role))
                  FILTER (WHERE o.id IS NOT NULL),
                '[]'
              ) AS orgs
            FROM own_auth_users u
            LEFT JOIN platform_user_roles r ON r.user_id = u.id
            LEFT JOIN own_auth_organisation_members m
              ON m.user_id = u.id AND m.status = 'active'
            LEFT JOIN own_auth_organisations o ON o.id = m.organisation_id
            GROUP BY u.id, u.name, u.email, r.role
            ORDER BY u.email
            LIMIT ${limit}
          `,
    );
    return rows.rows;
  },

  async searchOrganisations(query, limit, onlyOrgIds) {
    const pattern = `%${query}%`;
    const rows = await db.execute<{ id: string; name: string; memberCount: number }>(sql`
      SELECT o.id, o.name,
        (
          SELECT count(*)::int
          FROM own_auth_organisation_members m
          WHERE m.organisation_id = o.id AND m.status = 'active'
        ) AS "memberCount"
      FROM own_auth_organisations o
      WHERE (${
        query
          ? sql`o.name ILIKE ${pattern} OR EXISTS (
              SELECT 1
              FROM own_auth_organisation_members om
              JOIN own_auth_users ou ON ou.id = om.user_id
              WHERE om.organisation_id = o.id
                AND om.status = 'active'
                AND (ou.name ILIKE ${pattern} OR ou.email ILIKE ${pattern})
            )`
          : sql`true`
      })
      AND ${onlyOrgIds ? sql`o.id::text = ANY(${textArraySql(onlyOrgIds)})` : sql`true`}
      ORDER BY o.name
      LIMIT ${limit}
    `);
    return rows.rows;
  },

  async createOrganisation(tx, { name, ownerUserId }) {
    const id = randomUUID();
    await tx.execute(sql`
      INSERT INTO own_auth_organisations (id, name, slug, owner_user_id, created_at, updated_at)
      VALUES (${id}, ${name}, ${`sandbox-${id}`}, ${ownerUserId}, now(), now())
    `);
    await tx.execute(sql`
      INSERT INTO own_auth_organisation_members
        (id, organisation_id, user_id, role, status, joined_at, created_at, updated_at)
      VALUES (${randomUUID()}, ${id}, ${ownerUserId}, 'owner', 'active', now(), now(), now())
    `);
    return id;
  },

  async removeAllMembers(tx, orgId) {
    await tx.execute(sql`DELETE FROM own_auth_organisation_members WHERE organisation_id = ${orgId}`);
  },

  async deleteOrganisation(tx, orgId) {
    await tx.execute(sql`DELETE FROM own_auth_organisations WHERE id = ${orgId}`);
  },

  async listOrganisationUsers(orgId) {
    const rows = await db.execute<{
      id: string;
      name: string | null;
      email: string;
      role: string;
      orgs: AdminUserSummary["orgs"];
    }>(sql`
      SELECT u.id, u.name, u.email, COALESCE(r.role, 'user') AS role,
        json_build_array(json_build_object('id', o.id, 'name', o.name, 'role', m.role)) AS orgs
      FROM own_auth_organisation_members m
      JOIN own_auth_users u ON u.id = m.user_id
      JOIN own_auth_organisations o ON o.id = m.organisation_id
      LEFT JOIN platform_user_roles r ON r.user_id = u.id
      WHERE m.organisation_id = ${orgId} AND m.status = 'active'
      ORDER BY u.email
    `);
    return rows.rows;
  },

  async listUserOrganisations(userId) {
    const rows = await db.execute<{ id: string; name: string; role: string }>(
      sql`
        SELECT o.id, o.name, m.role
        FROM own_auth_organisation_members m
        JOIN own_auth_organisations o ON o.id = m.organisation_id
        WHERE m.user_id = ${userId} AND m.status = 'active'
        ORDER BY o.name
      `,
    );
    return rows.rows;
  },

  async listUserOrganisationIdsByJoinDate(userId) {
    const rows = await db.execute<{ id: string }>(
      sql`
        SELECT organisation_id::text AS id
        FROM own_auth_organisation_members
        WHERE user_id::text = ${userId} AND status = 'active'
        ORDER BY created_at, id
      `,
    );
    return rows.rows.map((row) => row.id);
  },

  async listOrgMemberUserIdsBySeat(orgId) {
    const rows = await db.execute<{ user_id: string }>(
      sql`
        SELECT user_id::text AS user_id
        FROM own_auth_organisation_members
        WHERE organisation_id::text = ${orgId} AND status = 'active'
        ORDER BY (role = 'owner') DESC, created_at, id
      `,
    );
    return rows.rows.map((row) => row.user_id);
  },

  async getOrganisationName(orgId) {
    const rows = await singleStatementDb.execute<{ name: string }>(
      sql`SELECT name FROM own_auth_organisations WHERE id = ${orgId} LIMIT 1`,
    );
    return rows.rows[0]?.name ?? "your organization";
  },

  async getOrganisationNames(orgIds) {
    if (orgIds.length === 0) return new Map();
    const rows = await singleStatementDb.execute<{ id: string; name: string }>(
      sql`SELECT id::text AS id, name FROM own_auth_organisations WHERE id::text IN (${sql.join(
        orgIds.map((id) => sql`${id}`),
        sql`, `,
      )})`,
    );
    return new Map(rows.rows.map((row) => [row.id, row.name]));
  },

  async countUsersAndOrganisations() {
    const rows = await db.execute<{ users: number; organisations: number }>(
      sql`SELECT
        (SELECT count(*)::int FROM own_auth_users) AS users,
        (SELECT count(*)::int FROM own_auth_organisations) AS organisations`,
    );
    return {
      users: rows.rows[0]?.users ?? 0,
      organisations: rows.rows[0]?.organisations ?? 0,
    };
  },
};
