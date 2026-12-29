import type {
  BlockedGuest,
  ContentReport,
  ContentReportStatus,
  GuestModerationSource,
  GuestModerationTarget,
  GuestReportReason,
} from "@magic-vault/shared";
import { CONTENT_REPORTS_PAGE_SIZE } from "@magic-vault/shared";
import { and, desc, eq, ne, or, type SQL } from "drizzle-orm";
import { authProvider } from "../auth";
import { db, type Transaction } from "../db";
import { blockedGuests, cardReservations, contentReports, tradeOffers } from "../db/schema";
import { logActivity } from "./activity-log";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  BlockedGuestLookup,
  GuestModerationInput,
  GuestReportInput,
  ModeratedGuest,
} from "./interfaces/guest-moderation";

const moderatedGuestColumns = {
  tradeOffer: {
    guestName: tradeOffers.guestName,
    guestContact: tradeOffers.guestContact,
    guestNote: tradeOffers.guestNote,
    guestKeyHash: tradeOffers.guestKeyHash,
    guestUserId: tradeOffers.guestUserId,
  },
  cardReservationRequest: {
    guestName: cardReservations.guestName,
    guestContact: cardReservations.guestContact,
    guestNote: cardReservations.guestNote,
    guestKeyHash: cardReservations.guestKeyHash,
    guestUserId: cardReservations.guestUserId,
  },
} as const;

async function findModeratedGuest(
  tx: Transaction,
  orgId: string,
  target: GuestModerationTarget,
): Promise<ModeratedGuest | null> {
  const [guest] =
    target.source === "tradeOffer"
      ? await tx
          .select(moderatedGuestColumns.tradeOffer)
          .from(tradeOffers)
          .where(
            and(
              eq(tradeOffers.orgId, orgId),
              eq(tradeOffers.guid, target.guid),
              ne(tradeOffers.linkKind, "inPerson"),
            ),
          )
          .limit(1)
      : await tx
          .select(moderatedGuestColumns.cardReservationRequest)
          .from(cardReservations)
          .where(and(eq(cardReservations.orgId, orgId), eq(cardReservations.requestGuid, target.guid)))
          .limit(1);
  return guest ?? null;
}

function sameGuestSql(orgId: string, guest: Pick<ModeratedGuest, "guestKeyHash" | "guestUserId">): SQL {
  const sameGuest = guest.guestUserId
    ? or(
        eq(blockedGuests.guestKeyHash, guest.guestKeyHash),
        eq(blockedGuests.guestUserId, guest.guestUserId),
      )
    : eq(blockedGuests.guestKeyHash, guest.guestKeyHash);
  return and(eq(blockedGuests.orgId, orgId), sameGuest) as SQL;
}

export async function loadBlockedGuests(tx: Transaction, orgId: string): Promise<BlockedGuestLookup> {
  const rows = await tx
    .select({ guestKeyHash: blockedGuests.guestKeyHash, guestUserId: blockedGuests.guestUserId })
    .from(blockedGuests)
    .where(eq(blockedGuests.orgId, orgId));
  return {
    guestKeyHashes: new Set(rows.map((row) => row.guestKeyHash)),
    guestUserIds: new Set(rows.flatMap((row) => (row.guestUserId ? [row.guestUserId] : []))),
  };
}

export function isBlockedGuest(
  lookup: BlockedGuestLookup,
  guest: Pick<ModeratedGuest, "guestKeyHash" | "guestUserId">,
): boolean {
  return (
    lookup.guestKeyHashes.has(guest.guestKeyHash) ||
    (guest.guestUserId !== null && lookup.guestUserIds.has(guest.guestUserId))
  );
}

export async function isGuestBlockedByOrg(
  orgId: string,
  guestKeyHash: string,
  guestUserId: string | null,
): Promise<boolean> {
  const [row] = await db
    .select({ id: blockedGuests.id })
    .from(blockedGuests)
    .where(sameGuestSql(orgId, { guestKeyHash, guestUserId }))
    .limit(1);
  return row !== undefined;
}

export function withoutGuestBlockedField<T extends { isGuestBlocked?: boolean }>(items: T[]): T[] {
  return items.map((item) => {
    const withoutField = { ...item };
    delete withoutField.isGuestBlocked;
    return withoutField;
  });
}

export async function blockGuest(
  tx: Transaction,
  audit: AuditRecorder,
  input: GuestModerationInput,
): Promise<boolean> {
  const guest = await findModeratedGuest(tx, input.orgId, input.target);
  if (!guest) return false;
  await tx
    .insert(blockedGuests)
    .values({
      orgId: input.orgId,
      guestKeyHash: guest.guestKeyHash,
      guestUserId: guest.guestUserId,
      guestName: guest.guestName,
      createdByUserId: input.userId,
    })
    .onConflictDoNothing();
  await logActivity(audit, {
    action: "guest.blocked",
    summary: guest.guestName,
    details: { source: input.target.source, guid: input.target.guid },
  });
  return true;
}

export async function unblockGuest(
  tx: Transaction,
  audit: AuditRecorder,
  input: GuestModerationInput,
): Promise<boolean> {
  const guest = await findModeratedGuest(tx, input.orgId, input.target);
  if (!guest) return false;
  await tx.delete(blockedGuests).where(sameGuestSql(input.orgId, guest));
  await logActivity(audit, {
    action: "guest.unblocked",
    summary: guest.guestName,
    details: { source: input.target.source, guid: input.target.guid },
  });
  return true;
}

export async function listBlockedGuests(tx: Transaction, orgId: string): Promise<BlockedGuest[]> {
  const rows = await tx
    .select({
      guid: blockedGuests.guid,
      guestName: blockedGuests.guestName,
      blockedAt: blockedGuests.createdAt,
    })
    .from(blockedGuests)
    .where(eq(blockedGuests.orgId, orgId))
    .orderBy(desc(blockedGuests.createdAt));
  return rows.map((row) => ({ ...row, blockedAt: row.blockedAt.toISOString() }));
}

export async function unblockGuestByGuid(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  guid: string,
): Promise<boolean> {
  const [removed] = await tx
    .delete(blockedGuests)
    .where(and(eq(blockedGuests.orgId, orgId), eq(blockedGuests.guid, guid)))
    .returning({ guestName: blockedGuests.guestName });
  if (!removed) return false;
  await logActivity(audit, {
    action: "guest.unblocked",
    summary: removed.guestName,
    details: { blockedGuestGuid: guid },
  });
  return true;
}

export async function findGuestToReport(
  tx: Transaction,
  audit: AuditRecorder,
  input: GuestReportInput,
): Promise<ModeratedGuest | null> {
  const guest = await findModeratedGuest(tx, input.orgId, input.target);
  if (!guest) return null;
  await logActivity(audit, {
    action: "guest.reported",
    summary: guest.guestName,
    details: { source: input.target.source, guid: input.target.guid, reason: input.report.reason },
  });
  return guest;
}

export async function saveContentReport(input: GuestReportInput, guest: ModeratedGuest): Promise<void> {
  await db.insert(contentReports).values({
    orgId: input.orgId,
    source: input.target.source,
    sourceGuid: input.target.guid,
    reason: input.report.reason,
    details: input.report.details || null,
    guestName: guest.guestName,
    guestContact: guest.guestContact,
    guestNote: guest.guestNote,
    guestKeyHash: guest.guestKeyHash,
    guestUserId: guest.guestUserId,
    reportedByUserId: input.userId,
  });
}

export async function listContentReports(status: ContentReportStatus): Promise<ContentReport[]> {
  const rows = await db
    .select()
    .from(contentReports)
    .where(eq(contentReports.status, status))
    .orderBy(desc(contentReports.createdAt), desc(contentReports.id))
    .limit(CONTENT_REPORTS_PAGE_SIZE);
  const orgNames = await authProvider.getOrganisationNames([...new Set(rows.map((row) => row.orgId))]);
  return rows.map((row) => ({
    guid: row.guid,
    status: row.status as ContentReportStatus,
    orgId: row.orgId,
    orgName: orgNames.get(row.orgId) ?? null,
    source: row.source as GuestModerationSource,
    sourceGuid: row.sourceGuid,
    reason: row.reason as GuestReportReason,
    details: row.details,
    guestName: row.guestName,
    guestContact: row.guestContact,
    guestNote: row.guestNote,
    guestUserId: row.guestUserId,
    reportedByUserId: row.reportedByUserId,
    createdAt: row.createdAt.toISOString(),
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
  }));
}

export async function resolveContentReport(guid: string, userId: string): Promise<boolean> {
  const resolved = await db
    .update(contentReports)
    .set({ status: "resolved", resolvedAt: new Date(), resolvedByUserId: userId })
    .where(and(eq(contentReports.guid, guid), eq(contentReports.status, "open")))
    .returning({ guid: contentReports.guid });
  return resolved.length > 0;
}

export async function purgeOrgContentReports(orgId: string, tx: Transaction | typeof db = db): Promise<void> {
  await tx.delete(contentReports).where(eq(contentReports.orgId, orgId));
}

export async function forgetGuestModerationUser(userId: string): Promise<void> {
  await db.update(blockedGuests).set({ guestUserId: null }).where(eq(blockedGuests.guestUserId, userId));
  await db.update(contentReports).set({ guestUserId: null }).where(eq(contentReports.guestUserId, userId));
  await db
    .update(contentReports)
    .set({ reportedByUserId: null })
    .where(eq(contentReports.reportedByUserId, userId));
}
