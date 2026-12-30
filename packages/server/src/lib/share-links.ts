import {
  DEFAULT_SHARE_LINK_SHOWS_STATS,
  SHARE_LINK_CREATION_RATE_LIMITED_ERROR_CODE,
  SHARE_LINK_CREATIONS_PER_SUBJECT_PER_HOUR,
  SHARE_LINK_LIMIT_REACHED_ERROR_CODE,
  SHARE_LINKS_PER_SUBJECT_MAX,
  bareShareLinkPath,
  publicShareLinkPath,
  shareLinkPath,
  shortLinkDomainUseOf,
  type PublicShareLinkTarget,
  type OrgShareLink,
  type ShareLinkCreateResult,
  type ShareLinkKind,
  type ShareLinkPurpose,
  type ShortenerLink,
} from "@magic-vault/shared";
import { and, desc, eq, gt, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { shareLinkAuditEntry, shareLinkSettingsAuditEntry } from "./audit/share-link-audit";
import type { AuditRecorder } from "./interfaces/audit";
import type { ShortLinkDomainRequest } from "./interfaces/short-link-domains";
import { collections, shareLinks, storageLocations } from "../db/schema";
import {
  CARD_SHARE_LINK_ISSUER,
  MONITOR_LINK_ISSUER,
  STORAGE_SHARE_LINK_ISSUER,
} from "./constants/auth";
import { ONE_MINUTE_MS } from "./constants/timing";
import type {
  IssueShareLinkInput,
  IssuedShareLink,
  RevokedShareLink,
  ShareLinkSettings,
  ShareLinkSettingsChange,
  ShareLinkSigningRow,
} from "./interfaces/share-tokens";
import {
  allowsLongShareLinks,
  cappedShareLinkLifetime,
  shareLinkMaxMinutes,
} from "./share-link-policy";
import { getShareLinkLengths } from "./share-link-lengths";
import { signShareToken } from "./share-tokens";
import { generateShortLinkCode } from "./short-link-codes";
import { loadOrgPublicOrigin, orgPublicLinkUrl } from "./org-domains";
import { deleteShortLinksAfterCommit, registerShortLinksAfterCommit } from "./short-link-changes";

const ISSUER_BY_KIND: Record<ShareLinkKind, string> = {
  collection: MONITOR_LINK_ISSUER,
  storage: STORAGE_SHARE_LINK_ISSUER,
  card: CARD_SHARE_LINK_ISSUER,
};

function wholeSeconds(date: Date): Date {
  return new Date(Math.floor(date.getTime() / 1000) * 1000);
}

export function signShareLinkRow(row: ShareLinkSigningRow): Promise<string> {
  return signShareToken({
    issuer: ISSUER_BY_KIND[row.linkKind as ShareLinkKind],
    linkGuid: row.guid,
    subjectGuid: row.subjectGuid,
    orgId: row.orgId,
    version: row.subjectVersion,
    issuedAt: row.issuedAt,
    expiresAt: row.expiresAt,
    showsPrices: row.showsPrices,
    showsScans: row.showsScans,
    showsStats: row.showsStats,
    requiresGuestContact: row.requiresGuestContact,
    requiresGuestAccount: row.requiresGuestAccount,
    purpose: row.purpose as ShareLinkPurpose,
  });
}

export async function signedShareLinkPath(row: ShareLinkSigningRow): Promise<string> {
  return shareLinkPath(row.linkKind as ShareLinkKind, row.subjectGuid, await signShareLinkRow(row));
}

async function sharedShareLinkPath(
  row: ShareLinkSigningRow & { isPublic: boolean },
  publicOrigin: string | null,
): Promise<string> {
  if (publicOrigin && row.linkKind !== "card") {
    return row.isPublic
      ? bareShareLinkPath(row.guid, null)
      : bareShareLinkPath(row.subjectGuid, await signShareLinkRow(row));
  }
  return row.isPublic
    ? publicShareLinkPath(row.linkKind as ShareLinkKind, row.guid)
    : signedShareLinkPath(row);
}

export async function shareLinkShortTarget(
  row: ShareLinkSigningRow & { shortCode: string; isPublic: boolean },
  targetOrigin: string | null,
): Promise<ShortenerLink> {
  return {
    code: row.shortCode,
    targetPath: await sharedShareLinkPath(row, targetOrigin),
    targetOrigin,
    expiresAt: row.linkKind === "card" ? null : row.expiresAt.toISOString(),
  };
}

export function shareLinkShortDomain(
  row: Pick<typeof shareLinks.$inferSelect, "purpose" | "shortDomain">,
): ShortLinkDomainRequest {
  return {
    use: shortLinkDomainUseOf(row.purpose as ShareLinkPurpose),
    chosenBaseUrl: row.shortDomain,
  };
}

const liveShareLinkConditions = and(isNull(shareLinks.revokedAt), gt(shareLinks.expiresAt, sql`now()`));

export async function findPublicShareLinkTarget(linkGuid: string): Promise<PublicShareLinkTarget | null> {
  const [row] = await db
    .select()
    .from(shareLinks)
    .where(
      and(
        eq(shareLinks.guid, linkGuid),
        eq(shareLinks.isPublic, true),
        inArray(shareLinks.linkKind, ["collection", "storage"]),
        liveShareLinkConditions,
      ),
    )
    .limit(1);
  if (!row) return null;
  return {
    kind: row.linkKind as PublicShareLinkTarget["kind"],
    subjectGuid: row.subjectGuid,
    token: await signShareLinkRow(row),
  };
}

export async function findShareLinkSignedPath(shortCode: string): Promise<string | null> {
  const [row] = await db
    .select()
    .from(shareLinks)
    .where(
      and(
        eq(shareLinks.shortCode, shortCode),
        inArray(shareLinks.linkKind, ["collection", "storage"]),
        liveShareLinkConditions,
      ),
    )
    .limit(1);
  return row ? signedShareLinkPath(row) : null;
}

export async function issueShareLink(
  tx: Transaction,
  audit: AuditRecorder,
  input: IssueShareLinkInput,
): Promise<IssuedShareLink> {
  const issuedAt = wholeSeconds(new Date());
  const expiresAt = new Date(issuedAt.getTime() + input.expiresInMinutes * ONE_MINUTE_MS);
  const [row] = await tx
    .insert(shareLinks)
    .values({
      orgId: input.orgId,
      linkKind: input.kind,
      collectionId: input.kind === "collection" ? input.subjectId : null,
      storageLocationId: input.kind === "storage" ? input.subjectId : null,
      collectionCardId: input.kind === "card" ? input.subjectId : null,
      subjectGuid: input.subjectGuid,
      subjectVersion: input.subjectVersion,
      purpose: input.purpose,
      showsPrices: input.showsPrices,
      showsScans: input.showsScans,
      showsStats: input.showsStats ?? DEFAULT_SHARE_LINK_SHOWS_STATS,
      requiresGuestContact: input.requiresGuestContact,
      requiresGuestAccount: input.requiresGuestAccount,
      isPublic: input.isPublic ?? false,
      issuedAt,
      expiresAt,
      createdByUserId: input.createdByUserId,
      shortCode: generateShortLinkCode(),
      shortDomain: input.shortDomain ?? null,
      label: input.label ?? null,
    })
    .returning();
  await audit.record(
    shareLinkAuditEntry(row, "created", {
      linkGuid: row.guid,
      purpose: row.purpose,
      showsPrices: row.showsPrices,
      showsScans: row.showsScans,
      ...(row.showsStats ? {} : { showsStats: false }),
      expiresAt: row.expiresAt.toISOString(),
      ...(row.label ? { label: row.label } : {}),
      ...(row.isPublic ? { isPublic: true } : {}),
    }),
  );
  const publicOrigin = await loadOrgPublicOrigin(tx, input.orgId);
  registerShortLinksAfterCommit(tx, [await shareLinkShortTarget(row, publicOrigin)]);
  const token = await signShareLinkRow(row);
  return {
    guid: row.guid,
    token,
    shortCode: row.shortCode,
    shortUrl: orgPublicLinkUrl(
      publicOrigin,
      row.shortCode,
      await sharedShareLinkPath(row, publicOrigin),
      shareLinkShortDomain(row),
    ),
    isPublic: row.isPublic,
    expiresAt,
  };
}

export async function findActiveShareLinkSettings(
  orgId: string,
  linkGuid: string,
): Promise<ShareLinkSettings | null> {
  const row = await db.query.shareLinks.findFirst({
    where: (t, { and, eq, isNull }) =>
      and(eq(t.guid, linkGuid), eq(t.orgId, orgId), isNull(t.revokedAt)),
    columns: {
      showsPrices: true,
      showsScans: true,
      showsStats: true,
      requiresGuestContact: true,
      requiresGuestAccount: true,
    },
  });
  return row ?? null;
}

export async function findLiveShareLinkShortUrl(
  orgId: string,
  linkGuid: string,
): Promise<string | null> {
  const [row] = await db
    .select()
    .from(shareLinks)
    .where(and(eq(shareLinks.guid, linkGuid), eq(shareLinks.orgId, orgId), liveShareLinkConditions))
    .limit(1);
  if (!row) return null;
  return db.transaction(async (tx) => {
    const publicOrigin = await loadOrgPublicOrigin(tx, orgId);
    return orgPublicLinkUrl(
      publicOrigin,
      row.shortCode,
      await sharedShareLinkPath(row, publicOrigin),
      shareLinkShortDomain(row),
    );
  });
}

export function listSubjectShareLinks(
  tx: Transaction,
  orgId: string,
  subjectGuid: string,
): Promise<OrgShareLink[]> {
  return listOrgShareLinks(tx, orgId, eq(shareLinks.subjectGuid, subjectGuid));
}

export function listOrgTradeShareLinks(tx: Transaction, orgId: string): Promise<OrgShareLink[]> {
  return listOrgShareLinks(tx, orgId, eq(shareLinks.purpose, "trade"));
}

export function listOrgCollectionShareLinks(tx: Transaction, orgId: string): Promise<OrgShareLink[]> {
  return listOrgShareLinks(tx, orgId, eq(shareLinks.linkKind, "collection"));
}

async function listOrgShareLinks(
  tx: Transaction,
  orgId: string,
  linkFilter: SQL,
): Promise<OrgShareLink[]> {
  const rows = await tx
    .select({
      link: shareLinks,
      collectionName: collections.name,
      locationName: storageLocations.name,
    })
    .from(shareLinks)
    .leftJoin(
      collections,
      and(
        eq(collections.id, shareLinks.collectionId),
        eq(collections.isDeleted, false),
        eq(collections.monitorLinkVersion, shareLinks.subjectVersion),
      ),
    )
    .leftJoin(
      storageLocations,
      and(
        eq(storageLocations.id, shareLinks.storageLocationId),
        eq(storageLocations.isDeleted, false),
        eq(storageLocations.shareLinkVersion, shareLinks.subjectVersion),
      ),
    )
    .where(
      and(
        eq(shareLinks.orgId, orgId),
        linkFilter,
        isNull(shareLinks.revokedAt),
        gt(shareLinks.expiresAt, sql`now()`),
        or(sql`${collections.id} is not null`, sql`${storageLocations.id} is not null`),
      ),
    )
    .orderBy(desc(shareLinks.issuedAt));
  const allowsLongLinks = await allowsLongShareLinks(tx, orgId);
  const publicOrigin = await loadOrgPublicOrigin(tx, orgId);
  const lengths = getShareLinkLengths();
  const links: OrgShareLink[] = [];
  for (const { link, collectionName, locationName } of rows) {
    const purpose = link.purpose as ShareLinkPurpose;
    const expiresAt = cappedShareLinkLifetime(
      link.issuedAt,
      link.expiresAt,
      shareLinkMaxMinutes(purpose, allowsLongLinks, lengths),
    )?.expiresAt;
    if (!expiresAt) continue;
    const token = await signShareLinkRow(link);
    links.push({
      guid: link.guid,
      kind: link.linkKind as ShareLinkKind,
      subjectGuid: link.subjectGuid,
      subjectName: collectionName ?? locationName ?? "",
      purpose,
      showsPrices: link.showsPrices,
      showsScans: link.showsScans,
      ...(link.showsStats ? {} : { showsStats: false }),
      requiresGuestContact: link.requiresGuestContact,
      requiresGuestAccount: link.requiresGuestAccount,
      shortDomain: link.shortDomain,
      createdAt: link.issuedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      token,
      shortCode: link.shortCode,
      shortUrl: orgPublicLinkUrl(
        publicOrigin,
        link.shortCode,
        await sharedShareLinkPath(link, publicOrigin),
        shareLinkShortDomain(link),
      ),
      ...(link.isPublic ? { isPublic: true } : {}),
      ...(link.label ? { label: link.label } : {}),
    });
  }
  return links;
}

export async function updateShareLinkSettings(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  linkGuid: string,
  change: ShareLinkSettingsChange,
): Promise<RevokedShareLink | null> {
  const isEditableLink = and(
    eq(shareLinks.guid, linkGuid),
    eq(shareLinks.orgId, orgId),
    inArray(shareLinks.linkKind, ["collection", "storage"]),
    liveShareLinkConditions,
  );
  const [existing] = await tx.select().from(shareLinks).where(isEditableLink).for("update");
  if (!existing) return null;
  const updated = {
    kind: existing.linkKind as ShareLinkKind,
    subjectGuid: existing.subjectGuid,
  };
  const changedKeys = (Object.keys(change) as (keyof ShareLinkSettingsChange)[]).filter(
    (key) => change[key] !== existing[key],
  );
  if (changedKeys.length === 0) return updated;
  await tx.update(shareLinks).set(change).where(isEditableLink);
  const changedValuesOf = (values: ShareLinkSettingsChange) => ({
    linkGuid,
    ...Object.fromEntries(changedKeys.map((key) => [key, values[key]])),
  });
  await audit.record(
    shareLinkSettingsAuditEntry(existing, changedValuesOf(existing), changedValuesOf(change)),
  );
  return updated;
}

const revokedShareLinkColumns = {
  guid: shareLinks.guid,
  linkKind: shareLinks.linkKind,
  subjectGuid: shareLinks.subjectGuid,
  shortCode: shareLinks.shortCode,
  collectionId: shareLinks.collectionId,
  storageLocationId: shareLinks.storageLocationId,
  collectionCardId: shareLinks.collectionCardId,
};

export async function revokeShareLink(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  linkGuid: string,
): Promise<RevokedShareLink | null> {
  const [row] = await tx
    .update(shareLinks)
    .set({ revokedAt: new Date() })
    .where(
      and(eq(shareLinks.guid, linkGuid), eq(shareLinks.orgId, orgId), isNull(shareLinks.revokedAt)),
    )
    .returning(revokedShareLinkColumns);
  if (!row) return null;
  await audit.record(shareLinkAuditEntry(row, "revoked", { linkGuid: row.guid }));
  deleteShortLinksAfterCommit(tx, [row.shortCode]);
  return { kind: row.linkKind as ShareLinkKind, subjectGuid: row.subjectGuid };
}

export async function shareLinkCreationRefusal(
  tx: Transaction,
  orgId: string,
  kind: ShareLinkKind,
  subjectGuid: string,
): Promise<ShareLinkCreateResult<never> | null> {
  const [{ liveShareLinks, shareLinksCreatedThisHour }] = await tx
    .select({
      liveShareLinks: sql<number>`count(*) FILTER (WHERE ${shareLinks.revokedAt} IS NULL AND ${shareLinks.expiresAt} > now())`.mapWith(Number),
      shareLinksCreatedThisHour: sql<number>`count(*) FILTER (WHERE ${shareLinks.issuedAt} > now() - interval '1 hour')`.mapWith(Number),
    })
    .from(shareLinks)
    .where(and(eq(shareLinks.orgId, orgId), eq(shareLinks.subjectGuid, subjectGuid)));
  if (liveShareLinks >= SHARE_LINKS_PER_SUBJECT_MAX[kind]) {
    return {
      success: false,
      errorCode: SHARE_LINK_LIMIT_REACHED_ERROR_CODE,
      message: `There are already ${SHARE_LINKS_PER_SUBJECT_MAX[kind]} active share links here. Revoke one to create another.`,
    };
  }
  if (shareLinksCreatedThisHour >= SHARE_LINK_CREATIONS_PER_SUBJECT_PER_HOUR) {
    return {
      success: false,
      errorCode: SHARE_LINK_CREATION_RATE_LIMITED_ERROR_CODE,
      message: `Up to ${SHARE_LINK_CREATIONS_PER_SUBJECT_PER_HOUR} share links can be created here per hour. Try again later.`,
    };
  }
  return null;
}

export function revokeShareLinksForSubject(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  subjectGuid: string,
): Promise<void> {
  return revokeShareLinksForSubjects(tx, audit, orgId, [subjectGuid]);
}

export async function revokeShareLinksForSubjects(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  subjectGuids: string[],
): Promise<void> {
  if (subjectGuids.length === 0) return;
  const revoked = await tx
    .update(shareLinks)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(shareLinks.orgId, orgId),
        inArray(shareLinks.subjectGuid, subjectGuids),
        isNull(shareLinks.revokedAt),
      ),
    )
    .returning(revokedShareLinkColumns);
  await audit.recordMany(
    revoked.map((row) => shareLinkAuditEntry(row, "revoked", { linkGuid: row.guid })),
  );
  deleteShortLinksAfterCommit(tx, revoked.map((row) => row.shortCode));
}
