import { randomUUID } from "node:crypto";
import type { AdminUserSummary, OrgRole } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import * as jose from "jose";
import { db, singleStatementDb } from "../db";
import { isCurrentNeonPassword } from "./neon-password";
import { neonSessionTokenOf } from "../lib/app-session-token";
import {
  APP_SESSION_LIFETIME_YEARS,
  APP_SESSION_RENEW_WHEN_YEARS_LEFT,
  NEON_JWT_CLOCK_TOLERANCE_SECONDS,
  NEON_MANAGEMENT_API_URL,
} from "../lib/constants/auth";
import type { AccountDeletionMembership, AuthProvider } from "../lib/interfaces/auth";
import { textArraySql } from "../lib/sql-arrays";

let jwks: ReturnType<typeof jose.createRemoteJWKSet> | undefined;
function getJwks() {
  if (!jwks) {
    jwks = jose.createRemoteJWKSet(
      new URL(`${process.env.NEON_AUTH_URL}/.well-known/jwks.json`),
    );
  }
  return jwks;
}

export const neonAuthProvider: AuthProvider = {
  async verifyToken(token) {
    try {
      const { payload } = await jose.jwtVerify(token, getJwks(), {
        issuer: new URL(process.env.NEON_AUTH_URL!).origin,
        clockTolerance: NEON_JWT_CLOCK_TOLERANCE_SECONDS,
      });
      return payload.sub ? { sub: payload.sub } : null;
    } catch {
      return null;
    }
  },

  async keepAppSessionSignedIn(userId, sessionToken) {
    await db.execute(sql`
      UPDATE neon_auth.session
      SET "expiresAt" = now() + make_interval(years => ${APP_SESSION_LIFETIME_YEARS}::int)
      WHERE token = ${neonSessionTokenOf(sessionToken)}
        AND "userId" = ${userId}
        AND "impersonatedBy" IS NULL
        AND "expiresAt" > now()
        AND "expiresAt" < now() + make_interval(years => ${APP_SESSION_RENEW_WHEN_YEARS_LEFT}::int)
    `);
  },

  isCurrentPassword: isCurrentNeonPassword,

  async getUserRole(userId) {
    const result = await db.execute(
      sql`SELECT role FROM neon_auth.user WHERE id = ${userId} LIMIT 1`,
    );
    return (result.rows[0]?.role as string) ?? "user";
  },

  async resolveOrgMembership(userId, orgId) {
    const rows = await db.execute<{ role: string }>(
      sql`SELECT role FROM neon_auth.member WHERE "organizationId" = ${orgId} AND "userId" = ${userId} LIMIT 1`,
    );
    const member = rows.rows[0];
    return member ? { role: member.role as OrgRole } : null;
  },

  async getUserContact(userId) {
    try {
      const result = await singleStatementDb.execute<{
        name: string | null;
        email: string | null;
      }>(
        sql`SELECT name, email FROM neon_auth.user WHERE id = ${userId} LIMIT 1`,
      );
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
      }>(
        sql`SELECT name, email FROM neon_auth.user WHERE id = ${userId} LIMIT 1`,
      );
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
            SELECT u.id, u.name, u.email, u.role,
              COALESCE(
                json_agg(json_build_object('id', o.id, 'name', o.name, 'role', m.role))
                  FILTER (WHERE o.id IS NOT NULL),
                '[]'
              ) AS orgs
            FROM neon_auth.user u
            LEFT JOIN neon_auth.member m ON m."userId" = u.id
            LEFT JOIN neon_auth.organization o ON o.id = m."organizationId"
            WHERE u.name ILIKE ${pattern} OR u.email ILIKE ${pattern}
              OR EXISTS (
                SELECT 1
                FROM neon_auth.member om
                JOIN neon_auth.organization oo ON oo.id = om."organizationId"
                WHERE om."userId" = u.id AND oo.name ILIKE ${pattern}
              )
            GROUP BY u.id, u.name, u.email, u.role
            ORDER BY u.email
            LIMIT ${limit}
          `
        : sql`
            SELECT u.id, u.name, u.email, u.role,
              COALESCE(
                json_agg(json_build_object('id', o.id, 'name', o.name, 'role', m.role))
                  FILTER (WHERE o.id IS NOT NULL),
                '[]'
              ) AS orgs
            FROM neon_auth.user u
            LEFT JOIN neon_auth.member m ON m."userId" = u.id
            LEFT JOIN neon_auth.organization o ON o.id = m."organizationId"
            GROUP BY u.id, u.name, u.email, u.role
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
        (SELECT count(*)::int FROM neon_auth.member m WHERE m."organizationId" = o.id) AS "memberCount"
      FROM neon_auth.organization o
      WHERE (${
        query
          ? sql`o.name ILIKE ${pattern} OR EXISTS (
              SELECT 1
              FROM neon_auth.member om
              JOIN neon_auth.user ou ON ou.id = om."userId"
              WHERE om."organizationId" = o.id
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
      INSERT INTO neon_auth.organization (id, name, slug, "createdAt")
      VALUES (${id}, ${name}, ${`sandbox-${id}`}, now())
    `);
    await tx.execute(sql`
      INSERT INTO neon_auth.member (id, "organizationId", "userId", role, "createdAt")
      VALUES (${randomUUID()}, ${id}, ${ownerUserId}, 'owner', now())
    `);
    return id;
  },

  async removeAllMembers(tx, orgId) {
    await tx.execute(sql`DELETE FROM neon_auth.member WHERE "organizationId"::text = ${orgId}`);
  },

  async deleteOrganisation(tx, orgId) {
    await tx.execute(sql`DELETE FROM neon_auth.organization WHERE id::text = ${orgId}`);
  },

  async listOrganisationUsers(orgId) {
    const rows = await db.execute<{
      id: string;
      name: string | null;
      email: string;
      role: string;
      orgs: AdminUserSummary["orgs"];
    }>(sql`
      SELECT u.id, u.name, u.email, u.role,
        json_build_array(json_build_object('id', o.id, 'name', o.name, 'role', m.role)) AS orgs
      FROM neon_auth.member m
      JOIN neon_auth.user u ON u.id = m."userId"
      JOIN neon_auth.organization o ON o.id = m."organizationId"
      WHERE m."organizationId" = ${orgId}
      ORDER BY u.email
    `);
    return rows.rows;
  },

  async listUserOrganisations(userId) {
    const rows = await db.execute<{ id: string; name: string; role: string }>(
      sql`
        SELECT o.id, o.name, m.role
        FROM neon_auth.member m
        JOIN neon_auth.organization o ON o.id = m."organizationId"
        WHERE m."userId" = ${userId}
        ORDER BY o.name
      `,
    );
    return rows.rows;
  },

  async listUserOrganisationIdsByJoinDate(userId) {
    const rows = await db.execute<{ id: string }>(
      sql`
        SELECT "organizationId"::text AS id
        FROM neon_auth.member
        WHERE "userId" = ${userId}
        ORDER BY "createdAt", id
      `,
    );
    return rows.rows.map((row) => row.id);
  },

  async listOrgMemberUserIdsBySeat(orgId) {
    const rows = await db.execute<{ userId: string }>(
      sql`
        SELECT "userId"
        FROM neon_auth.member
        WHERE "organizationId" = ${orgId}
        ORDER BY (role = 'owner') DESC, "createdAt", id
      `,
    );
    return rows.rows.map((row) => row.userId);
  },

  async getOrganisationName(orgId) {
    const rows = await singleStatementDb.execute<{ name: string }>(
      sql`SELECT name FROM neon_auth.organization WHERE id = ${orgId} LIMIT 1`,
    );
    return rows.rows[0]?.name ?? "your organization";
  },

  async getOrganisationNames(orgIds) {
    if (orgIds.length === 0) return new Map();
    const rows = await singleStatementDb.execute<{ id: string; name: string }>(
      sql`SELECT id::text AS id, name FROM neon_auth.organization WHERE id::text IN (${sql.join(
        orgIds.map((id) => sql`${id}`),
        sql`, `,
      )})`,
    );
    return new Map(rows.rows.map((row) => [row.id, row.name]));
  },

  async countUsersAndOrganisations() {
    const rows = await db.execute<{ users: number; organisations: number }>(
      sql`SELECT
        (SELECT count(*)::int FROM neon_auth.user) AS users,
        (SELECT count(*)::int FROM neon_auth.organization) AS organisations`,
    );
    return {
      users: rows.rows[0]?.users ?? 0,
      organisations: rows.rows[0]?.organisations ?? 0,
    };
  },

  accountDeletion: {
    isConfigured() {
      return Boolean(
        process.env.NEON_API_KEY && process.env.NEON_PROJECT_ID && process.env.NEON_BRANCH_ID,
      );
    },

    async listMemberships(userId) {
      const rows = await db.execute<AccountDeletionMembership>(sql`
        SELECT o.id::text AS id, o.name, m.role,
          (SELECT count(*)::int FROM neon_auth.member om
            WHERE om."organizationId" = o.id AND om."userId" <> m."userId") AS "otherMemberCount",
          (SELECT count(*)::int FROM neon_auth.member om
            WHERE om."organizationId" = o.id AND om."userId" <> m."userId" AND om.role = 'owner') AS "otherOwnerCount"
        FROM neon_auth.member m
        JOIN neon_auth.organization o ON o.id = m."organizationId"
        WHERE m."userId" = ${userId}
        ORDER BY o.name
      `);
      return rows.rows;
    },

    async deleteUser(userId) {
      const response = await fetch(
        `${NEON_MANAGEMENT_API_URL}/projects/${encodeURIComponent(process.env.NEON_PROJECT_ID!)}/branches/${encodeURIComponent(process.env.NEON_BRANCH_ID!)}/auth/users/${encodeURIComponent(userId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${process.env.NEON_API_KEY}` },
        },
      );
      if (!response.ok && response.status !== 404) {
        throw new Error(`Neon Auth refused to delete the user (status ${response.status}).`);
      }
    },
  },
};
