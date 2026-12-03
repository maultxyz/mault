import assert from "node:assert/strict";
import { test } from "node:test";
import { createAuditRecorder } from "../src/lib/audit/audit-log";
import { AUDIT_LOG_INSERT_CHUNK_SIZE } from "../src/lib/constants/audit";
import type { AuditRunner } from "../src/lib/interfaces/audit";

test("thousands of card changes are written in inserts small enough for Postgres", async () => {
  const insertedRowCounts: number[] = [];
  const runner = {
    insert: () => ({
      values: async (rows: unknown[]) => {
        insertedRowCounts.push(rows.length);
      },
    }),
  } as unknown as AuditRunner;
  const recorder = createAuditRecorder(runner, {
    orgId: "org",
    actorKind: "user",
    actorUserId: "user",
    impersonatedByUserId: null,
    apiKeyGuid: null,
  });
  const entryCount = AUDIT_LOG_INSERT_CHUNK_SIZE * 6 + 1;

  await recorder.recordMany(
    Array.from({ length: entryCount }, (_, index) => ({
      entityType: "collectionCard" as const,
      entityId: index,
      action: "card.costChanged",
    })),
  );

  assert.equal(insertedRowCounts.length, 7);
  assert.equal(
    insertedRowCounts.reduce((sum, count) => sum + count, 0),
    entryCount,
  );
  assert.ok(insertedRowCounts.every((count) => count <= AUDIT_LOG_INSERT_CHUNK_SIZE));
});

test("no entries means no insert", async () => {
  let inserts = 0;
  const runner = {
    insert: () => ({
      values: async () => {
        inserts++;
      },
    }),
  } as unknown as AuditRunner;
  const recorder = createAuditRecorder(runner, {
    orgId: "org",
    actorKind: "automatic",
    actorUserId: null,
    impersonatedByUserId: null,
    apiKeyGuid: null,
  });
  await recorder.recordMany([]);
  assert.equal(inserts, 0);
});
