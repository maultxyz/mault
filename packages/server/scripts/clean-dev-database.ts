/**
 * Deletes everything in a development database that isn't tied to a platform admin or moderator.
 *
 *   pnpm clean:dev-db                                        # dry run: counts only
 *   pnpm clean:dev-db --apply --confirm-host <database host> # delete
 *
 * Keeps: admin and moderator users, every organization one of them belongs to (with all its
 * data), and platform tables (catalog, prices, games, settings, announcements).
 * Deletes: every other user and organization from Neon Auth, every row of theirs in a table with
 * an org_id or user_id column (including rows of organizations that no longer exist), and their
 * ids from feature flag rollouts. Everything runs in one transaction.
 *
 * Database only: it never calls object storage, Stripe, the shortener, Cloudflare or the Neon API,
 * because a dev database copied from production holds production ids. Scan images, short links
 * and Stripe customers of deleted organizations stay where they are.
 * Restart the dev API afterwards: it caches roles, memberships and feature flags.
 */
import { PLATFORM_STAFF_ROLES } from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { parseArgs } from "node:util";
import { db, pool, type Transaction } from "../src/db";
import {
  DEV_DATABASE_CLEANUP_EXTRA_USER_OWNED_COLUMNS,
  DEV_DATABASE_CLEANUP_GUEST_USER_COLUMNS,
  DEV_DATABASE_CLEANUP_ORG_COLUMN,
  DEV_DATABASE_CLEANUP_TABLES_WHERE_MISSING_ORG_MEANS_A_DELETED_ORG,
  DEV_DATABASE_CLEANUP_USER_COLUMN,
} from "../src/lib/constants/dev-database-cleanup";

interface DeleteStep {
  table: string;
  condition: SQL;
}

interface KeptAccounts {
  staffUserIds: string[];
  keptOrgIds: string[];
}

const { values } = parseArgs({
  options: {
    apply: { type: "boolean", default: false },
    "confirm-host": { type: "string" },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function textArraySql(items: readonly string[]): SQL {
  return sql`ARRAY[${sql.join(
    items.map((item) => sql`${item}`),
    sql`, `,
  )}]::text[]`;
}

async function loadKeptAccounts(): Promise<KeptAccounts> {
  const staff = await db.execute<{ id: string; email: string; role: string }>(sql`
    SELECT id::text AS id, email, role
    FROM neon_auth.user
    WHERE role = ANY(${textArraySql(PLATFORM_STAFF_ROLES)})
    ORDER BY role, email
  `);
  if (staff.rows.length === 0) fail("No admin or moderator users found: refusing to delete every account.");
  const staffUserIds = staff.rows.map((row) => row.id);
  const orgs = await db.execute<{ id: string; name: string }>(sql`
    SELECT DISTINCT o.id::text AS id, o.name
    FROM neon_auth.organization o
    JOIN neon_auth.member m ON m."organizationId" = o.id
    WHERE m."userId"::text = ANY(${textArraySql(staffUserIds)})
    ORDER BY o.name
  `);
  console.log(`Kept users (${staff.rows.length}):`);
  for (const row of staff.rows) console.log(`  ${row.role}: ${row.email}`);
  console.log(`Kept organizations (${orgs.rows.length}):`);
  for (const row of orgs.rows) console.log(`  ${row.name} (${row.id})`);
  return { staffUserIds, keptOrgIds: orgs.rows.map((row) => row.id) };
}

async function tablesWithColumn(columnName: string): Promise<string[]> {
  const result = await db.execute<{ table_name: string }>(sql`
    SELECT c.table_name
    FROM information_schema.columns c
    JOIN information_schema.tables t
      ON t.table_schema = c.table_schema AND t.table_name = c.table_name AND t.table_type = 'BASE TABLE'
    WHERE c.table_schema = 'public' AND c.column_name = ${columnName}
    ORDER BY c.table_name
  `);
  return result.rows.map((row) => row.table_name);
}

async function buildDeleteSteps({ staffUserIds, keptOrgIds }: KeptAccounts): Promise<DeleteStep[]> {
  const keptOrgs = textArraySql(keptOrgIds);
  const staffUsers = textArraySql(staffUserIds);
  const tablesWhereMissingOrgMeansDeletedOrg = new Set<string>(
    DEV_DATABASE_CLEANUP_TABLES_WHERE_MISSING_ORG_MEANS_A_DELETED_ORG,
  );
  const orgSteps = (await tablesWithColumn(DEV_DATABASE_CLEANUP_ORG_COLUMN)).map((table) => ({
    table,
    condition: tablesWhereMissingOrgMeansDeletedOrg.has(table)
      ? sql`(org_id IS NULL OR NOT (org_id = ANY(${keptOrgs})))`
      : sql`(org_id IS NOT NULL AND NOT (org_id = ANY(${keptOrgs})))`,
  }));
  const userOwnedColumns = [
    ...(await tablesWithColumn(DEV_DATABASE_CLEANUP_USER_COLUMN)).map((table) => ({
      table,
      column: DEV_DATABASE_CLEANUP_USER_COLUMN,
    })),
    ...DEV_DATABASE_CLEANUP_EXTRA_USER_OWNED_COLUMNS,
  ];
  const userSteps = userOwnedColumns.map(({ table, column }) => ({
    table,
    condition: sql`NOT (${sql.identifier(column)} = ANY(${staffUsers}))`,
  }));
  const orphanSteps = [
    {
      table: "collection_card_stats_dirty",
      condition: sql`NOT EXISTS (SELECT 1 FROM collections c WHERE c.id = collection_card_stats_dirty.collection_id)`,
    },
  ];
  return [...orgSteps, ...userSteps, ...orphanSteps];
}

async function countRows(steps: DeleteStep[]): Promise<void> {
  for (const step of steps) {
    const result = await db.execute<{ count: number }>(
      sql`SELECT count(*)::int AS count FROM ${sql.identifier(step.table)} WHERE ${step.condition}`,
    );
    const count = result.rows[0]?.count ?? 0;
    if (count > 0) console.log(`  ${step.table}: ${count}`);
  }
}

async function countAuthRows({ staffUserIds, keptOrgIds }: KeptAccounts): Promise<void> {
  const result = await db.execute<{ users: number; organizations: number }>(sql`
    SELECT
      (SELECT count(*)::int FROM neon_auth.user WHERE NOT (id::text = ANY(${textArraySql(staffUserIds)}))) AS users,
      (SELECT count(*)::int FROM neon_auth.organization WHERE NOT (id::text = ANY(${textArraySql(keptOrgIds)}))) AS organizations
  `);
  console.log(`  neon_auth users: ${result.rows[0].users}`);
  console.log(`  neon_auth organizations: ${result.rows[0].organizations}`);
}

async function deleteUntilSettled(tx: Transaction, steps: DeleteStep[], deleted: Map<string, number>): Promise<void> {
  let pending = steps;
  while (pending.length > 0) {
    const blocked: DeleteStep[] = [];
    let lastError: unknown = null;
    for (const step of pending) {
      try {
        const count = await tx.transaction(async (savepoint) => {
          const result = await savepoint.execute(
            sql`DELETE FROM ${sql.identifier(step.table)} WHERE ${step.condition}`,
          );
          return result.rowCount ?? 0;
        });
        deleted.set(step.table, (deleted.get(step.table) ?? 0) + count);
      } catch (error) {
        blocked.push(step);
        lastError = error;
      }
    }
    if (blocked.length === pending.length) throw lastError;
    pending = blocked;
  }
}

async function clearGuestUsers(tx: Transaction, staffUserIds: string[]): Promise<void> {
  for (const { table, column } of DEV_DATABASE_CLEANUP_GUEST_USER_COLUMNS) {
    await tx.execute(sql`
      UPDATE ${sql.identifier(table)} SET ${sql.identifier(column)} = NULL
      WHERE ${sql.identifier(column)} IS NOT NULL AND NOT (${sql.identifier(column)} = ANY(${textArraySql(staffUserIds)}))
    `);
  }
}

async function pruneFeatureFlagOrganizations(tx: Transaction, keptOrgIds: string[]): Promise<number> {
  const keptOrgs = textArraySql(keptOrgIds);
  const result = await tx.execute(sql`
    UPDATE platform_feature_flags
    SET organization_ids = ARRAY(SELECT id FROM unnest(organization_ids) AS id WHERE id = ANY(${keptOrgs})),
        updated_at = now()
    WHERE NOT (organization_ids <@ ${keptOrgs})
  `);
  return result.rowCount ?? 0;
}

async function deleteAuthAccounts(
  tx: Transaction,
  { staffUserIds, keptOrgIds }: KeptAccounts,
): Promise<{ organizations: number; users: number }> {
  const keptOrgs = textArraySql(keptOrgIds);
  await tx.execute(sql`
    UPDATE neon_auth.session SET "activeOrganizationId" = NULL
    WHERE "activeOrganizationId" IS NOT NULL AND NOT ("activeOrganizationId" = ANY(${keptOrgs}))
  `);
  const organizations = await tx.execute(
    sql`DELETE FROM neon_auth.organization WHERE NOT (id::text = ANY(${keptOrgs}))`,
  );
  const users = await tx.execute(
    sql`DELETE FROM neon_auth.user WHERE NOT (id::text = ANY(${textArraySql(staffUserIds)}))`,
  );
  return { organizations: organizations.rowCount ?? 0, users: users.rowCount ?? 0 };
}

async function main() {
  if (process.env.AUTH_PROVIDER === "local") fail("Only Neon Auth databases are supported.");
  const host = new URL(process.env.DATABASE_URL ?? "postgres://unset").host;
  console.log(`Database host: ${host}`);
  if (values.apply && values["confirm-host"] !== host) {
    fail(`Pass --confirm-host ${host} with --apply to confirm this is the database to clean.`);
  }

  const kept = await loadKeptAccounts();
  const steps = await buildDeleteSteps(kept);

  if (!values.apply) {
    console.log("Rows that would be deleted:");
    await countRows(steps);
    await countAuthRows(kept);
    console.log(`Dry run: nothing deleted. Add --apply --confirm-host ${host} to delete.`);
    return;
  }

  const report = await db.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL statement_timeout = 0`);
    const deleted = new Map<string, number>();
    await deleteUntilSettled(tx, steps, deleted);
    await clearGuestUsers(tx, kept.staffUserIds);
    const flagsPruned = await pruneFeatureFlagOrganizations(tx, kept.keptOrgIds);
    const accounts = await deleteAuthAccounts(tx, kept);
    await deleteUntilSettled(tx, steps, deleted);
    return { deleted, flagsPruned, accounts };
  });

  console.log("Deleted:");
  for (const [table, count] of [...report.deleted].sort()) if (count > 0) console.log(`  ${table}: ${count}`);
  console.log(`  neon_auth organizations: ${report.accounts.organizations}`);
  console.log(`  neon_auth users: ${report.accounts.users}`);
  console.log(`Feature flags with organizations removed: ${report.flagsPruned}`);
  console.log("Restart the dev API: it caches roles, memberships and feature flags.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
