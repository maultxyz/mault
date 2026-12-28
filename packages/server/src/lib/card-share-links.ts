import {
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  shareLinkPath,
  type CardShareLink,
  type SharedCardLink,
} from "@magic-vault/shared";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db, type Transaction } from "../db";
import type { AuditRecorder } from "./interfaces/audit";
import { collectionCards, collections, shareLinks } from "../db/schema";
import { CARD_SHARE_LINK_ISSUER } from "./constants/auth";
import {
  SHARE_LINK_CACHE_MAX_ENTRIES,
  SHARE_LINK_CLAIMS_CACHE_TTL_MS,
} from "./constants/api-keys";
import {
  CARD_SHARE_LINK_LIFETIME_DAYS,
  CARD_SHARE_LINK_SHOWS_PRICES,
  CARD_SHARE_LINK_SUBJECT_VERSION,
} from "./constants/card-share-links";
import { MINUTES_PER_DAY } from "./constants/timing";
import type { CardShareLinkClaims } from "./interfaces/share-tokens";
import { issueShareLink, shareLinkShortDomain, signShareLinkRow } from "./share-links";
import { verifyShareToken } from "./share-tokens";
import { loadOrgPublicOrigin, orgPublicLinkUrl } from "./org-domains";
import { createTtlCache } from "./ttl-cache";

const verifiedCardShareLinks = createTtlCache<CardShareLinkClaims>({
  name: "shareLinks.cardClaims",
  hasSecretKeys: true,
  ttlMs: SHARE_LINK_CLAIMS_CACHE_TTL_MS,
  maxEntries: SHARE_LINK_CACHE_MAX_ENTRIES,
});

export async function verifyCardShareLink(token: string): Promise<CardShareLinkClaims | null> {
  const cached = verifiedCardShareLinks.get(token);
  if (cached) return cached;
  const claims = await loadCardShareLinkClaims(token);
  if (claims) verifiedCardShareLinks.set(token, claims);
  return claims;
}

export function forgetVerifiedCardShareLinks(linkGuid: string): void {
  verifiedCardShareLinks.deleteWhere(
    (token) => verifiedCardShareLinks.get(token)?.linkGuid === linkGuid,
  );
}

async function loadCardShareLinkClaims(token: string): Promise<CardShareLinkClaims | null> {
  const verified = await verifyShareToken(CARD_SHARE_LINK_ISSUER, token);
  if (!verified?.linkGuid) return null;
  const linkGuid = verified.linkGuid;
  const link = await db.query.shareLinks.findFirst({
    where: (t, { and, eq, isNull }) =>
      and(
        eq(t.guid, linkGuid),
        eq(t.orgId, verified.orgId),
        eq(t.linkKind, "card"),
        isNull(t.revokedAt),
      ),
    columns: { collectionCardId: true },
  });
  const collectionCardId = link?.collectionCardId;
  if (!collectionCardId) return null;
  const card = await db.query.collectionCards.findFirst({
    where: (t, { and, eq }) => and(eq(t.id, collectionCardId), eq(t.orgId, verified.orgId)),
    columns: { id: true, guid: true, collectionId: true, cardName: true },
  });
  if (!card?.guid) return null;
  const collection = await db.query.collections.findFirst({
    where: (t, { and, eq }) => and(eq(t.id, card.collectionId), eq(t.isDeleted, false)),
    columns: { id: true },
  });
  if (!collection) return null;
  return {
    linkGuid,
    collectionCardId: card.id,
    scanId: card.guid,
    collectionId: card.collectionId,
    cardName: card.cardName ?? "",
    orgId: verified.orgId,
    showsPrices: verified.showsPrices,
  };
}

export async function findOrIssueCardShareLink(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  scanId: string,
  createdByUserId: string,
): Promise<CardShareLink | null> {
  const [card] = await tx
    .select({ id: collectionCards.id })
    .from(collectionCards)
    .where(and(eq(collectionCards.guid, scanId), eq(collectionCards.orgId, orgId)))
    .for("update");
  if (!card) return null;
  const [existing] = await tx
    .select()
    .from(shareLinks)
    .where(
      and(
        eq(shareLinks.orgId, orgId),
        eq(shareLinks.linkKind, "card"),
        eq(shareLinks.collectionCardId, card.id),
        isNull(shareLinks.revokedAt),
        gt(shareLinks.expiresAt, sql`now()`),
      ),
    )
    .orderBy(desc(shareLinks.issuedAt))
    .limit(1);
  if (existing) {
    const token = await signShareLinkRow(existing);
    return {
      guid: existing.guid,
      token,
      shortCode: existing.shortCode,
      shortUrl: orgPublicLinkUrl(
        await loadOrgPublicOrigin(tx, orgId),
        existing.shortCode,
        shareLinkPath("card", existing.subjectGuid, token),
        shareLinkShortDomain(existing),
      ),
      expiresAt: existing.expiresAt.toISOString(),
    };
  }
  const issued = await issueShareLink(tx, audit, {
    orgId,
    kind: "card",
    subjectId: card.id,
    subjectGuid: scanId,
    subjectVersion: CARD_SHARE_LINK_SUBJECT_VERSION,
    purpose: "view",
    showsPrices: CARD_SHARE_LINK_SHOWS_PRICES,
    showsScans: true,
    requiresGuestContact: DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
    requiresGuestAccount: DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
    expiresInMinutes: CARD_SHARE_LINK_LIFETIME_DAYS * MINUTES_PER_DAY,
    createdByUserId,
  });
  return {
    guid: issued.guid,
    token: issued.token,
    shortCode: issued.shortCode,
    shortUrl: issued.shortUrl,
    expiresAt: issued.expiresAt.toISOString(),
  };
}

export async function listCollectionCardShareLinks(
  tx: Transaction,
  orgId: string,
  collectionGuid: string,
): Promise<SharedCardLink[]> {
  const rows = await tx
    .select({
      link: shareLinks,
      scanId: collectionCards.guid,
      cardName: collectionCards.cardName,
      setCode: collectionCards.cardSet,
    })
    .from(shareLinks)
    .innerJoin(
      collectionCards,
      and(
        eq(collectionCards.id, shareLinks.collectionCardId),
        eq(collectionCards.orgId, shareLinks.orgId),
      ),
    )
    .innerJoin(
      collections,
      and(
        eq(collections.id, collectionCards.collectionId),
        eq(collections.guid, collectionGuid),
        eq(collections.isDeleted, false),
      ),
    )
    .where(
      and(
        eq(shareLinks.orgId, orgId),
        eq(shareLinks.linkKind, "card"),
        isNull(shareLinks.revokedAt),
        gt(shareLinks.expiresAt, sql`now()`),
      ),
    )
    .orderBy(desc(shareLinks.issuedAt));
  const publicOrigin = await loadOrgPublicOrigin(tx, orgId);
  return Promise.all(
    rows.map(async ({ link, scanId, cardName, setCode }) => {
      const token = await signShareLinkRow(link);
      return {
        guid: link.guid,
        kind: "card" as const,
        subjectGuid: link.subjectGuid,
        scanId: scanId ?? link.subjectGuid,
        cardName: cardName ?? "",
        setCode,
        createdAt: link.issuedAt.toISOString(),
        token,
        shortCode: link.shortCode,
        shortUrl: orgPublicLinkUrl(
          publicOrigin,
          link.shortCode,
          shareLinkPath("card", link.subjectGuid, token),
          shareLinkShortDomain(link),
        ),
      };
    }),
  );
}
