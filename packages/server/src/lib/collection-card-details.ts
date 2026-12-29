import {
  PRICE_SOURCE_FIELDS,
  type CardAcquisitionCost,
  type CardScanOrigin,
  type CardStorageLocation,
  type CollectionCardDetails,
  type MatchedScanDiagnostics,
  type OrgRole,
  type PlayingCard,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import {
  collectionCards,
  collections,
  devices,
  games,
  intakeLots,
  storageLocations,
  unmatchedCards,
} from "../db/schema";
import { getUserDisplayName } from "../middleware/auth";
import { canViewCardCosts } from "./business-access";
import type {
  CardAlternativeMatchesRow,
  CardScanOriginRow,
  LoadedCollectionCardDetails,
} from "./interfaces/collection-card-details";
import { loadOrgPricing } from "./price-source";
import { resolveFoilMapImageUrl } from "./scan-foil-map";
import { applyCardPricesToScans } from "./card-search/card-prices";
import { hydrateSavedScans } from "./saved-cards";
import { resolveBackScanImageUrl, resolveScanImageUrl } from "./scan-images";

export async function loadCardStorageLocation(
  tx: Transaction,
  orgId: string,
  scanId: string,
): Promise<CardStorageLocation | null> {
  const [row] = await tx
    .select({
      guid: storageLocations.guid,
      name: storageLocations.name,
      position: collectionCards.locationPosition,
      batchSize: storageLocations.batchSize,
    })
    .from(collectionCards)
    .innerJoin(
      storageLocations,
      and(
        eq(storageLocations.id, collectionCards.locationId),
        eq(storageLocations.isDeleted, false),
      ),
    )
    .where(and(eq(collectionCards.guid, scanId), eq(collectionCards.orgId, orgId)))
    .limit(1);
  return row
    ? {
        guid: row.guid!,
        name: row.name,
        position: row.position ?? 0,
        batchSize: row.batchSize,
      }
    : null;
}

export async function loadCardScanOriginRow(
  tx: Transaction,
  orgId: string,
  scanId: string,
): Promise<CardScanOriginRow | null> {
  const deviceColumns = {
    deviceGuid: devices.guid,
    deviceName: devices.name,
    deviceIsDeleted: devices.isDeleted,
  };
  const [matched] = await tx
    .select({
      userId: collectionCards.scannedByUserId,
      scannedAt: collectionCards.scannedAt,
      ...deviceColumns,
    })
    .from(collectionCards)
    .leftJoin(devices, eq(devices.id, collectionCards.scannedByDeviceId))
    .where(and(eq(collectionCards.guid, scanId), eq(collectionCards.orgId, orgId)))
    .limit(1);
  if (matched) return matched;
  const [unmatched] = await tx
    .select({
      userId: unmatchedCards.scannedByUserId,
      scannedAt: unmatchedCards.scannedAt,
      ...deviceColumns,
    })
    .from(unmatchedCards)
    .leftJoin(devices, eq(devices.id, unmatchedCards.scannedByDeviceId))
    .where(and(eq(unmatchedCards.guid, scanId), eq(unmatchedCards.orgId, orgId)))
    .limit(1);
  return unmatched ?? null;
}

export async function toCardScanOrigin(
  row: CardScanOriginRow | null,
): Promise<CardScanOrigin | null> {
  if (!row) return null;
  return {
    scannedBy: row.userId
      ? { userId: row.userId, name: await getUserDisplayName(row.userId) }
      : null,
    device:
      row.deviceGuid && row.deviceName
        ? {
            guid: row.deviceGuid,
            name: row.deviceName,
            isDeleted: row.deviceIsDeleted ?? false,
          }
        : null,
    scannedAt: row.scannedAt.toISOString(),
  };
}

export async function loadCollectionCardDetails(
  tx: Transaction,
  orgId: string,
  orgRole: OrgRole,
  userId: string,
  scanId: string,
): Promise<LoadedCollectionCardDetails | null> {
  const canViewCosts = await canViewCardCosts(tx, orgId, orgRole, userId);
  const [row] = await tx
    .select({
      diagnostics: collectionCards.diagnostics,
      capturedImageDataUrl: collectionCards.capturedImageDataUrl,
      capturedImageKey: collectionCards.capturedImageKey,
      capturedBackImageDataUrl: collectionCards.capturedBackImageDataUrl,
      capturedBackImageKey: collectionCards.capturedBackImageKey,
      locationGuid: storageLocations.guid,
      locationName: storageLocations.name,
      locationPosition: collectionCards.locationPosition,
      locationBatchSize: storageLocations.batchSize,
      userId: collectionCards.scannedByUserId,
      scannedAt: collectionCards.scannedAt,
      deviceGuid: devices.guid,
      deviceName: devices.name,
      deviceIsDeleted: devices.isDeleted,
      card: collectionCards.card,
      alternativeMatches: collectionCards.alternativeMatches,
      gameKey: games.key,
      lang: collections.lang,
      isInLiveCollection: sql<boolean>`${collections.isDeleted} = false`,
      cost: sql<number | null>`CASE WHEN ${intakeLots.status} = 'open' THEN ${collectionCards.intakeOffer} ELSE ${collectionCards.acquisitionCost} END`,
      costCurrency: sql<string | null>`CASE WHEN ${intakeLots.status} = 'open' THEN ${collectionCards.intakeOfferCurrency} ELSE ${collectionCards.acquisitionCurrency} END`,
    })
    .from(collectionCards)
    .leftJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .leftJoin(
      storageLocations,
      and(eq(storageLocations.id, collectionCards.locationId), eq(storageLocations.isDeleted, false)),
    )
    .leftJoin(devices, eq(devices.id, collectionCards.scannedByDeviceId))
    .leftJoin(intakeLots, eq(intakeLots.id, collectionCards.intakeLotId))
    .where(and(eq(collectionCards.guid, scanId), eq(collectionCards.orgId, orgId)))
    .limit(1);
  if (!row) return null;
  const showsCost = canViewCosts && row.isInLiveCollection === true;
  const cost: CardAcquisitionCost | null = showsCost
    ? {
        cost: row.cost,
        currency:
          row.cost !== null && row.costCurrency
            ? row.costCurrency
            : PRICE_SOURCE_FIELDS[(await loadOrgPricing(tx, orgId)).source].currency,
      }
    : null;
  return {
    details: {
      diagnostics: (row.diagnostics as MatchedScanDiagnostics | null) ?? null,
      images: {
        capturedImageUrl: await resolveScanImageUrl(row),
        capturedBackImageUrl: await resolveBackScanImageUrl(row),
        foilMapImageUrl: await resolveFoilMapImageUrl(row),
      },
      location: row.locationGuid
        ? {
            guid: row.locationGuid,
            name: row.locationName ?? "",
            position: row.locationPosition ?? 0,
            batchSize: row.locationBatchSize,
          }
        : null,
      cost,
    },
    originRow: {
      userId: row.userId,
      scannedAt: row.scannedAt,
      deviceGuid: row.deviceGuid,
      deviceName: row.deviceName,
      deviceIsDeleted: row.deviceIsDeleted,
    },
    alternativeMatchesRow:
      row.lang !== null && Array.isArray(row.alternativeMatches) && row.alternativeMatches.length > 0
        ? {
            card: row.card as PlayingCard,
            alternativeMatches: row.alternativeMatches as PlayingCardWithDistance[],
            gameKey: row.gameKey,
            lang: row.lang,
          }
        : null,
  };
}

export async function hydrateCardAlternativeMatches(
  row: CardAlternativeMatchesRow | null,
): Promise<PlayingCardWithDistance[]> {
  if (!row) return [];
  const [scan] = await hydrateSavedScans(
    { gameKey: row.gameKey, lang: row.lang },
    [{ card: row.card, alternativeMatches: row.alternativeMatches }],
    { includeRaw: false },
  );
  const priced = await applyCardPricesToScans(
    row.gameKey,
    row.lang,
    ((scan?.alternativeMatches ?? []) as PlayingCardWithDistance[]).map((card) => ({ card })),
  );
  return priced.map(({ card }) => card);
}
