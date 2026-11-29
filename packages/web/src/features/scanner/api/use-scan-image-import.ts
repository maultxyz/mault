import { billingQueryOptions } from "@/features/billing/api/billing";
import { useCollections } from "@/features/collections/api/use-collections";
import {
  invalidateCollectionCards,
  invalidateUnmatchedCards,
} from "@/features/collections/lib/card-page-cache";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { usePendingScanSaves } from "@/features/scanner/api/use-pending-scan-saves";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import {
  orientDocumentScanImages,
  scanPageCardCropDataUrl,
} from "@/features/scanner/lib/scan-page-card-image";
import {
  drawScanImageFile,
  drawScanPageCardRegion,
  sortFilesByName,
} from "@/features/scanner/lib/scan-image-file";
import {
  SCAN_IMAGE_IMPORT_CHECK_BOTH_ORIENTATIONS,
  SCAN_IMAGE_IMPORT_MATCHES_NEEDED,
} from "@/lib/constants/scanner";
import type {
  QueuedScanImage,
  ScanImageImport,
  ScanImageImportItem,
} from "@/lib/interfaces/scanner";
import { scanLog } from "@/lib/scan-log";
import { generateScanId } from "@/lib/utils";
import {
  OCR_REGIONS_BY_GAME_KEY,
  resolveScanFoilType,
  detectedStampOf,
  readsPrintedLanguageEveryScan,
  scanOcrMode,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function useScanImageImport(
  collectionGuid: string | undefined,
): ScanImageImport {
  const { t } = useTranslation("cards");
  const queryClient = useQueryClient();
  const { saveCard, saveUnmatched } = usePendingScanSaves();
  const { collections } = useCollections();
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(
    orgSettingsQueryOptions(activeOrg?.id),
  );
  const isPrizePackStampDetectionEnabled = useFeatureFlag(
    "prizePackStampDetection",
  );
  const [items, setItems] = useState<ScanImageImportItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [hasHaltedOnFailure, setHasHaltedOnFailure] = useState(false);
  const hasHaltedOnFailureRef = useRef(false);
  const isRunningRef = useRef(false);
  const stopRequestedRef = useRef(false);
  const queueRef = useRef<QueuedScanImage[]>([]);

  const targetCollection = collections.find(
    (collection) => collection.guid === collectionGuid,
  );
  const targetGame = targetCollection?.game;
  const gameKey = targetGame?.key ?? "";
  const isOcrSupported = (OCR_REGIONS_BY_GAME_KEY[gameKey]?.length ?? 0) > 0;
  const latest = {
    t,
    saveCard,
    saveUnmatched,
    orgId: activeOrg?.id ?? null,
    ocrMode: scanOcrMode(
      orgSettings,
      isOcrSupported,
      readsPrintedLanguageEveryScan(targetCollection, gameKey),
    ),
    gameKey: gameKey || undefined,
    gameFoilTypes: targetGame?.foilTypes ?? [],
    isFoilStarDetectionEnabled: orgSettings?.foilStarDetectionEnabled ?? false,
    isPrizePackStampDetectionEnabled,
  };
  const latestRef = useRef(latest);
  latestRef.current = latest;

  useEffect(
    () => () => {
      stopRequestedRef.current = true;
      queueRef.current = [];
    },
    [collectionGuid],
  );

  const updateItem = useCallback(
    (id: string, update: Partial<ScanImageImportItem>) =>
      setItems((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, ...update } : item,
        ),
      ),
    [],
  );

  const identifyAndSaveImage = useCallback(
    async (
      targetCollectionGuid: string,
      item: ScanImageImportItem,
      file: File,
      isFromAutomaticFeeder: boolean,
    ): Promise<boolean> => {
      const {
        t,
        saveCard,
        saveUnmatched,
        orgId,
        ocrMode,
        gameKey: targetGameKey,
        gameFoilTypes,
        isFoilStarDetectionEnabled,
        isPrizePackStampDetectionEnabled,
      } = latestRef.current;
      updateItem(item.id, { status: "identifying" });
      let sourceCanvas: HTMLCanvasElement | null = null;
      try {
        const source = await (isFromAutomaticFeeder ? drawScanPageCardRegion : drawScanImageFile)(
          file,
        ).catch(() => null);
        if (!source) {
          updateItem(item.id, {
            status: "failed",
            failureMessage: t("importScans.unreadable"),
          });
          return true;
        }
        sourceCanvas = source.canvas;
        const { searchCardImageWithConsensus } =
          await import("@/features/scanner/lib/card-image-search");
        const outcome = await searchCardImageWithConsensus(
          source.canvas,
          () => {},
          source.imageContour,
          { collectionGuid: targetCollectionGuid },
          ocrMode,
          SCAN_IMAGE_IMPORT_MATCHES_NEEDED,
          SCAN_IMAGE_IMPORT_CHECK_BOTH_ORIENTATIONS,
          targetGameKey,
          null,
          source.cardContour ?? null,
        );
        const capturedImageUrl =
          isFromAutomaticFeeder && source.cardContourOnPage
            ? (
                await orientDocumentScanImages(
                  await scanPageCardCropDataUrl(file, source.cardContourOnPage),
                  undefined,
                  outcome.card ? outcome.debugImageUrl : null,
                  outcome.debugImageUrl,
                )
              ).capturedImageUrl
            : outcome.debugImageUrl;
        const scanTarget = {
          orgId,
          collectionGuid: targetCollectionGuid,
        };
        const scanId = generateScanId();
        const scannedAt = Date.now();

        if (outcome.card) {
          scanLog(
            `[scan-import] ${file.name} matched ${outcome.card.name} (${outcome.card.id})`,
          );
          const foilType = resolveScanFoilType({
            card: outcome.card,
            sessionFoilType: null,
            foilDetection: null,
            fallbackFoilTypes: gameFoilTypes,
            gameKey: targetGameKey,
            printedFoilMarker: outcome.matched?.diagnostics.printedFoilMarker,
            isNudgeFoilDetectionEnabled: false,
            isFoilStarDetectionEnabled,
          });
          const result = await saveCard({
            ...scanTarget,
            record: {
              scanId,
              card: outcome.card,
              isFoil: foilType != null || undefined,
              foilType: foilType ?? undefined,
              stamp:
                detectedStampOf(outcome.matched?.diagnostics.stampDetection, {
                  isPrizePackStampDetectionEnabled,
                }) ?? undefined,
              scannedAt,
              capturedImageUrl,
              alternativeMatches: outcome.alternativeMatches.length
                ? outcome.alternativeMatches
                : undefined,
              lowConfidenceMatch:
                outcome.matched?.lowConfidenceMatch || undefined,
              vectorizedOn: outcome.vectorizedOn,
              diagnostics: outcome.matched?.diagnostics,
            },
          });
          if (!result.success) {
            updateItem(item.id, {
              status: "failed",
              failureMessage: result.message,
            });
            return false;
          }
          updateItem(item.id, {
            status: "matched",
            matchedCardName: outcome.card.name,
          });
          return true;
        }

        scanLog(`[scan-import] ${file.name} did not match, saved for review`);
        const result = await saveUnmatched({
          ...scanTarget,
          record: {
            scanId,
            capturedImageUrl,
            scannedAt,
            vectorizedOn: outcome.vectorizedOn,
            diagnostics: outcome.noMatch?.diagnostics,
            embedding: outcome.noMatch?.embedding ?? undefined,
          },
        });
        if (!result.success) {
          updateItem(item.id, {
            status: "failed",
            failureMessage: result.message,
          });
          return false;
        }
        updateItem(item.id, { status: "unmatched" });
        return true;
      } catch (err) {
        console.error(`[scan-import] ${file.name} failed:`, err);
        updateItem(item.id, {
          status: "failed",
          failureMessage: t("importScans.identifyFailed"),
        });
        return true;
      } finally {
        releaseCanvases([sourceCanvas]);
      }
    },
    [updateItem],
  );

  const runQueue = useCallback(() => {
    if (!collectionGuid || isRunningRef.current) return;
    isRunningRef.current = true;
    stopRequestedRef.current = false;
    setIsRunning(true);
    void (async () => {
      try {
        while (!stopRequestedRef.current) {
          const next = queueRef.current.shift();
          if (!next) break;
          const canContinue = await identifyAndSaveImage(
            collectionGuid,
            next.item,
            next.file,
            next.isFromAutomaticFeeder,
          );
          if (!canContinue) {
            hasHaltedOnFailureRef.current = true;
            setHasHaltedOnFailure(true);
            queueRef.current = [];
            break;
          }
        }
      } finally {
        if (stopRequestedRef.current) queueRef.current = [];
        isRunningRef.current = false;
        setIsRunning(false);
        void invalidateCollectionCards(queryClient, collectionGuid);
        void invalidateUnmatchedCards(queryClient, collectionGuid);
        const { orgId } = latestRef.current;
        if (orgId) {
          void queryClient.invalidateQueries({
            queryKey: billingQueryOptions(orgId).queryKey,
          });
        }
      }
    })();
  }, [collectionGuid, identifyAndSaveImage, queryClient]);

  const enqueueFiles = useCallback(
    (files: File[], { isFromAutomaticFeeder = false } = {}) => {
      if (!collectionGuid || hasHaltedOnFailureRef.current) return;
      const queued = files
        .filter((file) => file.type.startsWith("image/"))
        .map(
          (file): QueuedScanImage => ({
            file,
            isFromAutomaticFeeder,
            item: {
              id: generateScanId(),
              fileName: file.name,
              status: "queued",
            },
          }),
        );
      if (queued.length === 0) return;
      queueRef.current.push(...queued);
      setItems((previous) => [...previous, ...queued.map(({ item }) => item)]);
      runQueue();
    },
    [collectionGuid, runQueue],
  );

  const clear = useCallback(() => {
    if (isRunningRef.current) return;
    queueRef.current = [];
    setItems([]);
    hasHaltedOnFailureRef.current = false;
    setHasHaltedOnFailure(false);
  }, []);

  const importFiles = useCallback(
    (files: File[]) => {
      if (isRunningRef.current) return;
      clear();
      enqueueFiles(sortFilesByName(files));
    },
    [clear, enqueueFiles],
  );

  const stop = useCallback(() => {
    stopRequestedRef.current = true;
    queueRef.current = [];
  }, []);

  return {
    items,
    isRunning,
    hasHaltedOnFailure,
    importFiles,
    enqueueFiles,
    clear,
    stop,
  };
}
