import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards } from "../db/schema";
import { lateSaveBinEmptiedAtSql } from "./bin-emptying";
import { CARD_AUDIT_ACTION_PREFIX } from "./constants/audit";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  CardToResort,
  FindCardToResortInput,
  MoveResortedCardInput,
} from "./interfaces/resort-scan";

export async function findCardToResort(
  tx: Transaction,
  { collectionId, cardId, scanIsFoil }: FindCardToResortInput,
): Promise<CardToResort | null> {
  const [candidate] = await tx
    .select({
      id: collectionCards.id,
      isFoil: collectionCards.isFoil,
      foilType: collectionCards.foilType,
      stamp: collectionCards.stamp,
      condition: collectionCards.condition,
      hasCapturedImage: sql<boolean>`(${collectionCards.capturedImageKey} IS NOT NULL OR ${collectionCards.capturedImageDataUrl} IS NOT NULL)`,
      scannedAt: collectionCards.scannedAt,
      scannedByUserId: collectionCards.scannedByUserId,
      scannedByDeviceId: collectionCards.scannedByDeviceId,
      locationId: collectionCards.locationId,
    })
    .from(collectionCards)
    .where(
      and(
        eq(collectionCards.collectionId, collectionId),
        eq(collectionCards.cardId, cardId),
      ),
    )
    .orderBy(
      ...(scanIsFoil ? [desc(collectionCards.isFoil)] : []),
      asc(collectionCards.scannedAt),
      asc(collectionCards.id),
    )
    .limit(1)
    .for("update", { skipLocked: true });
  return candidate ?? null;
}

export async function moveResortedCard(
  tx: Transaction,
  audit: AuditRecorder,
  {
    resortedCard,
    orgId,
    collectionId,
    scanId,
    scannedAt,
    binNumber,
    scannedByUserId,
    scannedByDeviceId,
    capturedImage,
    capturedBackImage,
  }: MoveResortedCardInput,
): Promise<void> {
  await tx
    .update(collectionCards)
    .set({
      guid: scanId,
      scannedAt: new Date(scannedAt),
      binNumber: binNumber ?? null,
      binEmptiedAt: lateSaveBinEmptiedAtSql(orgId, collectionId, binNumber, scannedAt),
      locationId: null,
      locationPosition: null,
      scannedByUserId,
      scannedByDeviceId,
      ...(capturedImage
        ? {
            capturedImageDataUrl: capturedImage.dataUrl,
            capturedImageKey: capturedImage.key,
            capturedBackImageDataUrl: capturedBackImage?.dataUrl ?? null,
            capturedBackImageKey: capturedBackImage?.key ?? null,
          }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(collectionCards.id, resortedCard.id));
  await audit.recordMany([
    {
      entityType: "collectionCard",
      entityId: resortedCard.id,
      action: `${CARD_AUDIT_ACTION_PREFIX}rescanned`,
      before: {
        scannedAt: resortedCard.scannedAt.toISOString(),
        userId: resortedCard.scannedByUserId,
        deviceId: resortedCard.scannedByDeviceId,
      },
      after: binNumber ?? null,
    },
    ...(resortedCard.locationId === null
      ? []
      : [
          {
            entityType: "collectionCard" as const,
            entityId: resortedCard.id,
            action: `${CARD_AUDIT_ACTION_PREFIX}locationChanged`,
            before: resortedCard.locationId,
            after: null,
          },
        ]),
  ]);
}
