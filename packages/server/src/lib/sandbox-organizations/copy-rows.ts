import { getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import type { Transaction } from "../../db";
import type { OrgRowsCopy, SandboxCopyScope } from "../interfaces/sandbox-organizations";
import { sandboxGuidSql, sourceColumnSql } from "./identifiers";

function isFilledByDatabase(column: PgColumn): boolean {
  return column.generated !== undefined || column.columnType === "PgSerial";
}

function copiedValueSql(key: string, column: PgColumn, { sandboxOrgId }: SandboxCopyScope): SQL {
  if (key === "orgId") return sql`${sandboxOrgId}::text`;
  if (key === "guid") return sandboxGuidSql(sandboxOrgId, sourceColumnSql(column));
  if (key.endsWith("UserId") && !column.notNull) return sql`NULL`;
  return sourceColumnSql(column);
}

export async function copyOrgRows(
  tx: Transaction,
  scope: SandboxCopyScope,
  { table, overrides = {}, where = sql`true` }: OrgRowsCopy,
): Promise<void> {
  const columns = Object.entries(getTableColumns(table)).filter(([, column]) => !isFilledByDatabase(column));
  await tx.execute(sql`
    INSERT INTO ${table} (${sql.join(columns.map(([, column]) => sql.identifier(column.name)), sql`, `)})
    SELECT ${sql.join(
      columns.map(([key, column]) => overrides[key] ?? copiedValueSql(key, column, scope)),
      sql`, `,
    )}
    FROM ${table} s
    WHERE s.org_id = ${scope.sourceOrgId} AND ${where}
  `);
}
