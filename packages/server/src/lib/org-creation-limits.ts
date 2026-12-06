import { eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { ORG_CREATION_LIMIT_LOCK_PREFIX } from "./constants/org-creation-limits";
import type {
  OrgCreationLimitCheck,
  OrgCreationLimitExceeded,
  OrgCreationLimitMessageCheck,
} from "./interfaces/org-creation-limits";

export async function orgCreationLimitExceeded(
  tx: Transaction,
  check: OrgCreationLimitCheck,
): Promise<OrgCreationLimitExceeded | null> {
  const newRowCount = check.newRowCount ?? 1;
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`${ORG_CREATION_LIMIT_LOCK_PREFIX}${check.lockName}:${check.orgId}`}))`,
  );
  const [{ liveRows, rowsCreatedInWindow }] = await tx
    .select({
      liveRows: sql<number>`count(*) FILTER (WHERE ${check.liveRowCondition})`.mapWith(Number),
      rowsCreatedInWindow: sql<number>`count(*) FILTER (WHERE ${check.createdAtColumn} > now() - ${check.creationWindow}::interval)`.mapWith(Number),
    })
    .from(check.table)
    .where(eq(check.orgIdColumn, check.orgId));
  if (liveRows + newRowCount > check.maxLiveRows) return "liveRows";
  if (rowsCreatedInWindow + newRowCount > check.maxRowsCreatedPerWindow) {
    return "creationRate";
  }
  return null;
}

export async function orgCreationLimitMessage(
  tx: Transaction,
  check: OrgCreationLimitMessageCheck,
): Promise<string | null> {
  const exceeded = await orgCreationLimitExceeded(tx, check);
  if (exceeded === "liveRows") {
    return `An organization can have up to ${check.maxLiveRows} ${check.pluralEntityName}. Delete some first.`;
  }
  if (exceeded === "creationRate") {
    const windowName = check.creationWindow.replace(/^1 /, "");
    return `Up to ${check.maxRowsCreatedPerWindow} ${check.pluralEntityName} can be created per ${windowName}. Try again later.`;
  }
  return null;
}
