import {
  DEFAULT_CARD_CONDITION,
  needsTokenBackChoice,
  parseScanRouteReason,
  newCopyConditionFields,
  toCardCondition,
  toCardmarketCondition,
  type PlayingCardWithDistance,
  type ScanSaveRequestFields,
  type ScannedCard,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { collectionCards, collections, storageLocations } from "../../db/schema";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { moveCardsToLocation } from "../../lib/storage-locations";
import { isPrivateLocation } from "../../lib/private-inventory";
import { findLocationId } from "../storage-locations/shared";
import {
  acquireDeviceLease,
  UNIDENTIFIED_SORTER_LEASE_KEY,
} from "../../lib/device-leases";
import { acquireLock, isLockedByOtherUser } from "../../lib/scan-lock";
import {
  deleteScanImages,
  resolveScanImageUrl,
  storeScanImage,
} from "../../lib/scan-images";
import { recordDeviceSorted } from "../../lib/device-alerts";
import { loadScanSaveContext } from "../../lib/scan-save-context";
import { GAME_SORT_SAVE_REFUSED_MESSAGE } from "../../lib/constants/game-sort";
import { lateSaveBinEmptiedAtSql } from "../../lib/bin-emptying";
import {
  consumeDailyScan,
  dailyScanLimitForPlan,
  dailyScanLimitMessage,
} from "../../lib/scan-usage";
import { emitCollectionCardsChanged, emitToSession } from "../../lib/session-stream";
import {
  getUserDisplayName,
  isPlatformStaff,
  markRequestAsCardWrite,
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { fullBinFromFill } from "./bin-limit";
import { isScanSaved } from "./scan-saved";
import {
  recordCardsStoredWebhookEvents,
  recordWebhookEvent,
} from "../../lib/webhooks/event-outbox";
import { notifyCardScanned } from "./notify-card-scanned";
import { loadOrgPlan } from "./scan-limit";
import { databaseErrorResponse } from "../../lib/database-error-response";
import { startScanSaveTimer } from "../../lib/scan-save-timing";
import { SCAN_SAVE_TRANSACTION_SETTINGS } from "../../lib/constants/timing";
import { toSavedCardSnapshots, withoutRawCardData } from "../../lib/saved-cards";
import { loadCachedCollectionScope } from "../../lib/collection-scope-read-cache";
import { findCardToResort, moveResortedCard } from "../../lib/resort-scan";
import {
  applyScanPickListUpdate,
  isScanSavePickListUpdate,
} from "../../lib/scan-pick-list";
import { sorterLimitMessage } from "../../lib/plan-limit-messages";
import { connectedSorterLimitForPlan, orgHasFeature } from "../../lib/plan-config";
import { STORAGE_UPGRADE_MESSAGE } from "../../lib/constants/plan-access";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { acceptsCardmarketConditions } from "../../lib/condition-scale";
import { STORAGE_LOCATION_NOT_FOUND_MESSAGE } from "../../lib/constants/storage-locations";
import { boundedScanDiagnostics } from "../../lib/scan-diagnostics";

export const addCollectionCardRoute = new Hono<AppEnv>().post(
  "/:guid/cards",
  requireAuth,
  requireOrg,
  markRequestAsCardWrite,
  rejectWhileImpersonating,
  async (c) => {
    const saveTimer = startScanSaveTimer("card");
    const guid = c.req.param("guid");
    const userId = c.get("userId");
    const orgId = c.get("orgId");
    const {
      scanId,
      card,
      scannedAt,
      binNumber,
      capturedImageUrl,
      capturedBackImageUrl,
      isFoil,
      foilType,
      stamp,
      condition: requestedCondition,
      cardmarketCondition: requestedCardmarketCondition,
      alternativeMatches,
      lowConfidenceMatch: requestedLowConfidenceMatch,
      routeReason: requestedRouteReason,
      diagnostics,
      vectorizedOn,
      deviceGuid,
      isRetry,
      pickListUpdate,
      storageLocationGuid,
      startsStorageBatch,
      scannedWithSorter,
    } = await c.req.json<ScannedCard & ScanSaveRequestFields>();
    saveTimer.markStage("requestBodyRead");
    if (pickListUpdate !== undefined && !isScanSavePickListUpdate(pickListUpdate))
      return c.json({ success: false, message: "Invalid pick-list update." }, 400);
    if (storageLocationGuid != null && !UUID_PATTERN.test(storageLocationGuid))
      return c.json({ success: false, message: "Invalid storage location." }, 400);
    const parsedRouteReason = binNumber != null ? parseScanRouteReason(requestedRouteReason) : null;
    const isStaff = await isPlatformStaff(userId);
    const { condition, cardmarketCondition } = newCopyConditionFields(
      { condition: requestedCondition ?? DEFAULT_CARD_CONDITION, cardmarketCondition: requestedCardmarketCondition },
      acceptsCardmarketConditions({ orgId, isStaff }),
    );
    const routeReason =
      parsedRouteReason && isFeatureEnabled("routeReasons", { orgId, isStaff })
        ? parsedRouteReason
        : null;
    const lowConfidenceMatch =
      requestedLowConfidenceMatch ||
      (isFeatureEnabled("tokenBackChoices", { orgId, isStaff }) &&
        needsTokenBackChoice({ card, stamp }));
    const isSorterScan =
      scannedWithSorter !== false || !isFeatureEnabled("sorterOnlyScanLocks", { orgId, isStaff });

    if (
      isRetry &&
      (await isScanSaved(c.get("jwtClaims"), collectionCards, scanId))
    ) {
      return c.json({
        success: true,
        data: { scanId, card, scannedAt, binNumber } as ScannedCard,
      });
    }

    saveTimer.markStage("retryCheckDone");
    const displayName = await getUserDisplayName(userId);
    const { ok: lockOk, isNewSession } = isSorterScan
      ? acquireLock(guid, userId, orgId, displayName)
      : { ok: !isLockedByOtherUser(guid, userId), isNewSession: false };
    if (!lockOk) {
      return c.json(
        {
          success: false,
          message:
            "Another org member is currently scanning into this collection.",
        },
        423,
      );
    }

    type AddCardResult =
      | { success: true; data: ScannedCard }
      | {
          success: false;
          message: string;
          scanLimitReached?: boolean;
          sorterLimitReached?: boolean;
          binLimitReached?: boolean;
          binNumber?: number;
          storageLocationUnavailable?: boolean;
        };

    let keepOnlyExistingImage = false;
    const storedImagesRequest = saveTimer.markStageWhenSettled(
      "imagesStored",
      Promise.all([
        storeScanImage(
          { orgId, collectionGuid: guid, scanId, kind: "cards" },
          capturedImageUrl,
        ),
        storeScanImage(
          { orgId, collectionGuid: guid, scanId, kind: "cards", side: "back" },
          capturedBackImageUrl,
        ),
      ]),
    );
    storedImagesRequest.catch(() => undefined);
    const prefetchedSnapshotsRequest = loadCachedCollectionScope(
      c.get("jwtClaims"),
      orgId,
      guid,
    )
      .catch(() => null)
      .then((scope) => {
        if (!scope) return null;
        const snapshots = toSavedCardSnapshots(scope, card, alternativeMatches);
        snapshots.catch(() => undefined);
        return { scope, snapshots };
      });
    let countsDailyScanAfterCommit = false;
    let dailyScanPlan: string | undefined;
    const deleteStoredImages = async () => {
      const [storedImage, storedBackImage] = await storedImagesRequest;
      deleteScanImages([storedImage.key, storedBackImage.key]);
    };
    try {
      const [[storedImage, storedBackImage], prefetchedSnapshots] =
        await Promise.all([storedImagesRequest, prefetchedSnapshotsRequest]);
      const { result, collectionName, gameName, gameId } = await auditedQuery<{
        result: AddCardResult;
        collectionName: string | undefined;
        gameName: string | undefined;
        gameId: number | null;
      }>(c, async (tx, audit) => {
        saveTimer.markStage("databaseConnectionAcquired");
        countsDailyScanAfterCommit = false;
        const saveContext = await loadScanSaveContext(tx, {
          orgId,
          collectionGuid: guid,
          scanId,
          deviceGuid,
          binNumberToCheck: isRetry ? null : (binNumber ?? null),
        });
        if (!saveContext)
          return {
            result: { success: false, message: "Collection not found." },
            collectionName: undefined,
            gameName: undefined,
            gameId: null,
          };
        if (saveContext.collection.sortsByGame)
          return {
            result: { success: false, message: GAME_SORT_SAVE_REFUSED_MESSAGE },
            collectionName: saveContext.collection.name,
            gameName: undefined,
            gameId: null,
          };
        const {
          collection,
          scansToday,
          isAlreadySaved: alreadySaved,
          scannedByDeviceId,
          openIntakeLotId: intakeLotId,
          binFill,
          resortsMatchingCards,
          resortStartedAt,
          workflowRunStartedAt,
        } = saveContext;

        const savedCardSnapshotsRequest =
          prefetchedSnapshots &&
          prefetchedSnapshots.scope.gameKey === collection.gameKey &&
          prefetchedSnapshots.scope.lang === collection.lang
            ? prefetchedSnapshots.snapshots
            : toSavedCardSnapshots(
                { gameKey: collection.gameKey, lang: collection.lang },
                card,
                alternativeMatches,
              );
        savedCardSnapshotsRequest.catch(() => undefined);

        let storageLocationId: number | null = null;
        if (storageLocationGuid) {
          const storageAllowed = await orgHasFeature(tx, orgId, "storage");
          storageLocationId = storageAllowed
            ? await findLocationId(tx, orgId, storageLocationGuid)
            : null;
          if (storageLocationId === null) {
            return {
              result: {
                success: false,
                message: storageAllowed
                  ? STORAGE_LOCATION_NOT_FOUND_MESSAGE
                  : STORAGE_UPGRADE_MESSAGE,
                storageLocationUnavailable: true,
              },
              collectionName: undefined,
              gameName: undefined,
              gameId: null,
            };
          }
        }

        const plan = await loadOrgPlan(tx, orgId);
        const dailyLimit = dailyScanLimitForPlan(plan);
        const scanLimitReachedResult = {
          result: {
            success: false as const,
            message: dailyScanLimitMessage(dailyLimit),
            scanLimitReached: true,
          },
          collectionName: undefined,
          gameName: undefined,
          gameId: null,
        };
        if (dailyLimit != null && scansToday >= dailyLimit) {
          return scanLimitReachedResult;
        }

        const sorterLimit = connectedSorterLimitForPlan(plan);
        if (
          isSorterScan &&
          !acquireDeviceLease(
            orgId,
            deviceGuid ?? UNIDENTIFIED_SORTER_LEASE_KEY,
            sorterLimit,
          )
        ) {
          return {
            result: {
              success: false,
              message: sorterLimitMessage(sorterLimit),
              sorterLimitReached: true,
            },
            collectionName: undefined,
            gameName: undefined,
            gameId: null,
          };
        }

        if (binNumber != null && !isRetry) {
          const fullBin = fullBinFromFill(binNumber, binFill);
          if (fullBin) {
            return {
              result: {
                success: false,
                message: `Bin ${fullBin.binNumber} is full (${fullBin.count}/${fullBin.capacity} cards). Empty it to continue scanning.`,
                binLimitReached: true,
                binNumber: fullBin.binNumber,
              },
              collectionName: undefined,
              gameName: undefined,
              gameId: null,
            };
          }
        }

        const [dailyScanConsumed, cardToResort] = await Promise.all([
          alreadySaved || dailyLimit == null || consumeDailyScan(orgId, plan),
          alreadySaved || storageLocationId !== null || !resortsMatchingCards
            ? null
            : findCardToResort(tx, {
                collectionId: collection.id,
                cardId: (card as PlayingCardWithDistance).id,
                scanIsFoil: isFoil ?? false,
                resortStartedAt,
                workflowRunStartedAt,
              }),
        ]);
        if (!dailyScanConsumed) {
          return scanLimitReachedResult;
        }
        if (!alreadySaved && dailyLimit == null) {
          countsDailyScanAfterCommit = true;
          dailyScanPlan = plan;
        }
        if (cardToResort) {
          await moveResortedCard(tx, audit, {
            resortedCard: cardToResort,
            orgId,
            collectionId: collection.id,
            scanId,
            scannedAt,
            startsStorageBatch: startsStorageBatch === true,
            binNumber,
            scannedByUserId: userId,
            scannedByDeviceId,
            capturedImage: cardToResort.hasCapturedImage ? null : storedImage,
            capturedBackImage: cardToResort.hasCapturedImage ? null : storedBackImage,
          });
          await applyScanPickListUpdate(tx, orgId, pickListUpdate);
          await recordWebhookEvent(tx, orgId, { type: "card.scanned", scanId });
          if (cardToResort.hasCapturedImage) keepOnlyExistingImage = true;
          await tx
            .update(collections)
            .set({ updatedAt: new Date() })
            .where(eq(collections.id, collection.id));
          return {
            result: {
              success: true,
              data: {
                scanId,
                card,
                scannedAt,
                binNumber,
                capturedImageUrl,
                isFoil: cardToResort.isFoil,
                foilType: cardToResort.foilType ?? undefined,
                stamp: cardToResort.stamp ?? undefined,
                condition: toCardCondition(cardToResort.condition),
                cardmarketCondition: toCardmarketCondition(cardToResort.cardmarketCondition) ?? undefined,
                alternativeMatches,
                lowConfidenceMatch,
              } as ScannedCard,
            },
            collectionName: collection.name,
            gameName: collection.gameName ?? undefined,
            gameId: collection.gameId,
          };
        }

        const saved = await savedCardSnapshotsRequest;
        const touchedCollection = tx
          .$with("touched_collection")
          .as(
            tx
              .update(collections)
              .set({ updatedAt: new Date() })
              .where(eq(collections.id, collection.id))
              .returning({ id: collections.id }),
          );
        const inserted = await tx
          .with(touchedCollection)
          .insert(collectionCards)
          .values({
            guid: scanId,
            collectionId: collection.id,
            cardId: (card as PlayingCardWithDistance).id,
            card: saved.card,
            scannedAt: new Date(scannedAt),
            binNumber: binNumber ?? null,
            startsStorageBatch: startsStorageBatch === true,
            binEmptiedAt: lateSaveBinEmptiedAtSql(
              orgId,
              collection.id,
              binNumber,
              new Date(scannedAt).getTime(),
            ),
            capturedImageDataUrl: storedImage.dataUrl,
            capturedImageKey: storedImage.key,
            capturedBackImageDataUrl: storedBackImage.dataUrl,
            capturedBackImageKey: storedBackImage.key,
            isFoil: isFoil ?? false,
            foilType: foilType ?? null,
            stamp: stamp ?? null,
            condition,
            cardmarketCondition,
            alternativeMatches: saved.alternativeMatches,
            lowConfidenceMatch: lowConfidenceMatch ?? false,
            routeReason,
            diagnostics: boundedScanDiagnostics(diagnostics),
            scannedByUserId: userId,
            scannedByDeviceId,
            intakeLotId,
            orgId,
          })
          .onConflictDoNothing()
          .returning({ id: collectionCards.id });
        if (inserted.length > 0) {
          await applyScanPickListUpdate(tx, orgId, pickListUpdate);
          await recordWebhookEvent(tx, orgId, { type: "card.scanned", scanId });
        }

        const placesInStorageLocation =
          storageLocationId !== null &&
          !alreadySaved &&
          (!saveContext.collection.isPrivate || (await isPrivateLocation(tx, storageLocationId)));
        if (storageLocationId !== null && placesInStorageLocation) {
          await moveCardsToLocation(tx, null, {
            orgId,
            locationId: storageLocationId,
            scanIds: [scanId],
          });
          await tx
            .update(storageLocations)
            .set({ lastUsedAt: new Date() })
            .where(eq(storageLocations.id, storageLocationId));
          if (storageLocationGuid)
            await recordCardsStoredWebhookEvents(tx, orgId, storageLocationGuid, [scanId]);
        }

        return {
          result: {
            success: true,
            data: {
              scanId,
              card,
              scannedAt,
              binNumber,
              capturedImageUrl,
              isFoil,
              foilType,
              stamp,
              condition,
              cardmarketCondition: cardmarketCondition ?? undefined,
              alternativeMatches,
              lowConfidenceMatch,
              routeReason: routeReason ?? undefined,
            } as ScannedCard,
          },
          collectionName: collection.name,
          gameName: collection.gameName ?? undefined,
          gameId: collection.gameId,
        };
      }, SCAN_SAVE_TRANSACTION_SETTINGS);
      saveTimer.markStage("transactionCommitted");
      saveTimer.finish(scanId, result.success ? "saved" : "rejected");
      if (!result.success || keepOnlyExistingImage) {
        await deleteStoredImages();
      }
      if (result.success) {
        const [slimCard] = withoutRawCardData([result.data]);
        result.data = {
          ...slimCard,
          capturedImageUrl: keepOnlyExistingImage
            ? undefined
            : await resolveScanImageUrl({
                capturedImageKey: storedImage.key,
                capturedImageDataUrl: storedImage.dataUrl,
              }),
        };
        if (countsDailyScanAfterCommit) {
          consumeDailyScan(orgId, dailyScanPlan).catch((err) => {
            console.error("[scan-usage] Failed to count daily scan:", err);
          });
        }
        void recordDeviceSorted(orgId, deviceGuid, {
          orgId,
          scanId,
          card: card as PlayingCardWithDistance,
          hasAlternatives: !!alternativeMatches?.length,
          scannedAt,
          vectorizedOn,
          scannedByUserId: userId,
          deviceGuid,
        });
        emitToSession(orgId, guid, "card_added", result.data);
        emitCollectionCardsChanged(orgId, guid, { isScanSave: true });

        notifyCardScanned({
          orgId,
          collectionGuid: guid,
          isNewSession,
          card: card as PlayingCardWithDistance,
          isFoil,
          foilType,
          collectionName,
          gameName,
          gameId,
          capturedImageUrl,
        });
      }
      if (
        !result.success &&
        (result.scanLimitReached || result.sorterLimitReached)
      ) {
        return c.json(result, 402);
      }
      if (!result.success && result.binLimitReached) {
        return c.json(result, 409);
      }
      return c.json(result);
    } catch (err) {
      saveTimer.finish(scanId, "failed");
      await deleteStoredImages();
      emitToSession(orgId, guid, "scan_error", {
        message: "Failed to save card to collection.",
        timestamp: Date.now(),
      });
      return databaseErrorResponse(c, err);
    }
  },
);
