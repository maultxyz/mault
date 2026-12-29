import { SET_NAME_MAX_LENGTH } from "@magic-vault/shared";
import { and, count, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { collections } from "../db/schema";
import {
  COLLECTION_CREATIONS_PER_HOUR,
  COLLECTIONS_PER_ORG_LIMIT,
  HOURLY_CREATION_WINDOW,
} from "./constants/org-creation-limits";
import { orgCreationLimitMessage } from "./org-creation-limits";
import { orgPlanLimit } from "./plan-config";
import { currentPreviewPlan } from "./plan-preview";

export async function countLiveCollections(
  tx: Transaction,
  orgId: string,
): Promise<number> {
  const [row] = await tx
    .select({ total: count() })
    .from(collections)
    .where(and(eq(collections.orgId, orgId), eq(collections.isDeleted, false)));
  return row?.total ?? 0;
}

export function hasUnlimitedCollections(isStaff: boolean): boolean {
  return isStaff && !currentPreviewPlan();
}

export async function collectionPlanLimitForUser(
  tx: Transaction,
  orgId: string,
  isStaff: boolean,
): Promise<number | null> {
  return hasUnlimitedCollections(isStaff) ? null : orgPlanLimit(tx, orgId, "collections");
}

export function collectionCreationLimitMessage(
  tx: Transaction,
  orgId: string,
): Promise<string | null> {
  return orgCreationLimitMessage(tx, {
    table: collections,
    orgIdColumn: collections.orgId,
    createdAtColumn: collections.createdAt,
    liveRowCondition: sql`${collections.isDeleted} = false`,
    lockName: "collections",
    orgId,
    maxLiveRows: COLLECTIONS_PER_ORG_LIMIT,
    maxRowsCreatedPerWindow: COLLECTION_CREATIONS_PER_HOUR,
    creationWindow: HOURLY_CREATION_WINDOW,
    pluralEntityName: "collections",
  });
}

export function isValidCollectionName(name: unknown): name is string {
  return (
    typeof name === "string" &&
    name.trim().length > 0 &&
    name.trim().length <= SET_NAME_MAX_LENGTH
  );
}
