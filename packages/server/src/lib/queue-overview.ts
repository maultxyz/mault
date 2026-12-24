import type { QueueOverview } from "@magic-vault/shared";
import { asc, sql } from "drizzle-orm";
import { authProvider } from "../auth";
import { db } from "../db";
import { bulkJobs } from "../db/schema";
import { bulkJobRowColumns, toBulkJob } from "./bulk-jobs/jobs";
import { withStarterNames } from "./bulk-jobs/starter-names";
import { QUEUE_OVERVIEW_MAX_ROWS } from "./constants/queue-overview";
import { countPriceSyncQueue, listPriceSyncQueue } from "./price-sync-queue-overview";

export async function loadQueueOverview(): Promise<QueueOverview> {
  const rows = await db
    .select({
      ...bulkJobRowColumns,
      updatedAt: bulkJobs.updatedAt,
      totalRowCount: sql<number>`(count(*) OVER ())::int`,
    })
    .from(bulkJobs)
    .orderBy(sql`${bulkJobs.status} = 'failed' DESC`, asc(bulkJobs.id))
    .limit(QUEUE_OVERVIEW_MAX_ROWS);
  const counts = await countPriceSyncQueue(db);
  const entries = await listPriceSyncQueue(db, QUEUE_OVERVIEW_MAX_ROWS);
  const orgNames = await authProvider.getOrganisationNames([
    ...new Set([...rows, ...entries].map((row) => row.orgId)),
  ]);
  const jobs = await withStarterNames(rows.map(toBulkJob));
  return {
    bulkJobs: rows.map((row, index) => ({
      orgId: row.orgId,
      orgName: orgNames.get(row.orgId) ?? null,
      job: jobs[index],
      updatedAt: row.updatedAt.toISOString(),
    })),
    bulkJobCount: rows[0]?.totalRowCount ?? 0,
    priceSync: {
      counts,
      entries: entries.map((entry) => ({ ...entry, orgName: orgNames.get(entry.orgId) ?? null })),
    },
  };
}
