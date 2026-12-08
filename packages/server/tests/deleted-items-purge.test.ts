import assert from "node:assert/strict";
import { test } from "node:test";
import { getTableColumns, getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import * as schema from "../src/db/schema";
import {
  TABLES_KEPT_WHILE_CARDS_REFERENCE_THEM,
  TABLES_PURGED_WITH_CHILD_ROWS,
  TABLES_PURGED_WITH_STORED_OBJECTS,
  TABLES_PURGED_WITHOUT_CHILD_ROWS,
} from "../src/lib/deleted-items-purge";

const PLATFORM_TABLES_NEVER_PURGED = new Set(["games", "announcements", "feature_highlights"]);

const softDeletableTables = Object.values(schema)
  .filter((value): value is PgTable => is(value, PgTable))
  .filter((table) => "isDeleted" in getTableColumns(table));

const purgedTableNames = new Set(
  [
    ...TABLES_PURGED_WITHOUT_CHILD_ROWS,
    ...TABLES_PURGED_WITH_STORED_OBJECTS,
    ...TABLES_KEPT_WHILE_CARDS_REFERENCE_THEM,
    ...TABLES_PURGED_WITH_CHILD_ROWS,
  ].map(({ table }) => getTableName(table)),
);

test("every org-owned soft-deletable table is purged after the retention period", () => {
  const orgOwnedTableNames = softDeletableTables
    .map((table) => getTableName(table))
    .filter((name) => !PLATFORM_TABLES_NEVER_PURGED.has(name));
  assert.ok(orgOwnedTableNames.length > 0);
  assert.deepEqual(
    orgOwnedTableNames.filter((name) => !purgedTableNames.has(name)),
    [],
  );
});

test("every purged table records when its rows were deleted", () => {
  const tablesWithoutDeletedAt = softDeletableTables
    .filter((table) => purgedTableNames.has(getTableName(table)))
    .filter((table) => !("deletedAt" in getTableColumns(table)))
    .map((table) => getTableName(table));
  assert.deepEqual(tablesWithoutDeletedAt, []);
});
