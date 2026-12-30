import { storageLabelPath, type ShortenerLink, type StorageLabelLink } from "@magic-vault/shared";
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { storageLocations } from "../db/schema";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  StorageLabelShortTargetRow,
  StorageLocationLinkRow,
} from "./interfaces/short-links";
import { revokeShareLinksForSubjects } from "./share-links";
import { forgetSharedStorageReads } from "./shared-storage-reads-cache";
import { generateShortLinkCode } from "./short-link-codes";
import { deleteShortLinksAfterCommit, registerShortLinksAfterCommit } from "./short-link-changes";
import { deleteShortLinks, shortLinkUrlFor } from "./shortener-client";
import { integerArraySql, textArraySql } from "./sql-arrays";
import { forgetVerifiedStorageShareLinks } from "./storage-share-links";

export function storageLabelShortTarget(location: StorageLabelShortTargetRow): ShortenerLink {
  return {
    code: location.labelShortCode,
    targetPath: storageLabelPath({ locationGuid: location.guid, orgId: location.orgId }),
    expiresAt: null,
  };
}

function selectLiveLocationLinks(tx: Transaction, orgId: string, locationGuids: string[]) {
  return tx
    .select({
      id: storageLocations.id,
      guid: storageLocations.guid,
      labelShortCode: storageLocations.labelShortCode,
    })
    .from(storageLocations)
    .where(
      and(
        eq(storageLocations.orgId, orgId),
        eq(storageLocations.isDeleted, false),
        inArray(storageLocations.guid, locationGuids),
      ),
    );
}

export async function ensureStorageLabelLinks(
  tx: Transaction,
  orgId: string,
  locationGuids: string[],
): Promise<StorageLabelLink[]> {
  const locations = await selectLiveLocationLinks(tx, orgId, locationGuids);
  const locationsWithoutLink = locations.filter((location) => !location.labelShortCode);
  if (locationsWithoutLink.length === 0) return locations.map(toStorageLabelLink);
  const assigned = await tx.execute(sql`
    UPDATE ${storageLocations}
    SET label_short_code = assigned.code, updated_at = now()
    FROM unnest(
      ${integerArraySql(locationsWithoutLink.map((location) => location.id))},
      ${textArraySql(locationsWithoutLink.map(() => generateShortLinkCode()))}
    ) AS assigned(id, code)
    WHERE ${storageLocations.id} = assigned.id
      AND ${storageLocations.labelShortCode} IS NULL
    RETURNING ${storageLocations.guid} AS guid, ${storageLocations.labelShortCode} AS label_short_code
  `);
  registerShortLinksAfterCommit(
    tx,
    (assigned.rows as { guid: string; label_short_code: string }[]).map((row) =>
      storageLabelShortTarget({ guid: row.guid, orgId, labelShortCode: row.label_short_code }),
    ),
  );
  return (await selectLiveLocationLinks(tx, orgId, locationGuids)).map(toStorageLabelLink);
}

function toStorageLabelLink(location: StorageLocationLinkRow): StorageLabelLink {
  return {
    guid: location.guid!,
    labelShortUrl: location.labelShortCode ? shortLinkUrlFor(location.labelShortCode) : null,
  };
}

export async function releaseDeletedStorageLocationLinks(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  deletedLocations: StorageLocationLinkRow[],
): Promise<void> {
  const locationGuids = deletedLocations.map((location) => location.guid!);
  await revokeShareLinksForSubjects(tx, audit, orgId, locationGuids);
  const labelShortCodes = deletedLocations.flatMap((location) =>
    location.labelShortCode ? [location.labelShortCode] : [],
  );
  if (labelShortCodes.length === 0) return;
  await tx
    .update(storageLocations)
    .set({ labelShortCode: null })
    .where(and(eq(storageLocations.orgId, orgId), inArray(storageLocations.guid, locationGuids)));
  deleteShortLinksAfterCommit(tx, labelShortCodes);
}

export function forgetDeletedStorageLocationLinks(locationGuids: string[]): void {
  for (const locationGuid of locationGuids) {
    forgetVerifiedStorageShareLinks(locationGuid);
    forgetSharedStorageReads(locationGuid);
  }
}

export async function releaseLabelLinksOfDeletedStorageLocations(): Promise<number> {
  const deletedLocationsWithLinks = await db
    .select({ id: storageLocations.id, labelShortCode: storageLocations.labelShortCode })
    .from(storageLocations)
    .where(and(eq(storageLocations.isDeleted, true), isNotNull(storageLocations.labelShortCode)));
  if (deletedLocationsWithLinks.length === 0) return 0;
  await deleteShortLinks(deletedLocationsWithLinks.map((location) => location.labelShortCode!));
  await db
    .update(storageLocations)
    .set({ labelShortCode: null })
    .where(inArray(storageLocations.id, deletedLocationsWithLinks.map((location) => location.id)));
  return deletedLocationsWithLinks.length;
}
