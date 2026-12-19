import { useQuery } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useCallback, useRef, useState } from "react";
import {
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_SCAN_REGION,
  OCR_REGIONS_BY_GAME_KEY,
  type PlayingCard,
  resolveScanFoilType,
  detectedStampOf,
  type ScannedCard,
  readsPrintedLanguageEveryScan,
  scanOcrMode,
  scanPileCardOf,
  CARD_SEARCH_ALL_LANGUAGES,
  correctedScanFoilType,
  type CardContour,
} from "@magic-vault/shared";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { billingQueryOptions } from "@/features/org/api/billing";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { usePendingSaves } from "@/features/scanner/api/use-pending-saves";
import { useScanDestination } from "@/features/scanner/api/use-scan-destination";
import { useScanRemoval } from "@/features/scanner/api/use-scan-removal";
import { useKeptFrame } from "@/features/scanner/api/use-kept-frame";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { canIncludeBatchScanCard } from "@/features/scanner/lib/batch-scan";
import { imageToJpegTempFile } from "@/features/scanner/lib/frame";
import { findCardsInFrame, identifyCardInFrame, refineCardContour } from "@/features/scanner/lib/multi-card";
import { useActiveOrgId } from "@/hooks/use-org";
import { BATCH_PHOTO_JPEG_QUALITY } from "@/lib/constants/scanner";
import type {
  BatchScanCard,
  BatchScanMode,
  BatchScanPhotoInfo,
  BatchScanProgress,
  CapturedFrame,
} from "@/lib/interfaces/scanner";

export function useBatchScan(initialMode: BatchScanMode) {
  const orgId = useActiveOrgId();
  const { collection } = useScanTarget();
  const scanDestination = useScanDestination();
  const storageLocationGuid =
    scanDestination.destination.kind === "storage"
      ? (scanDestination.destination.storageLocationGuid ?? undefined)
      : undefined;
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(orgId));
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const canDetectAgain = billing?.featureFlags?.batchScanRedetect === true;
  const keptFrame = useKeptFrame();
  const { saveCard, saveUnmatched } = usePendingSaves();
  const [photo, setPhoto] = useState<BatchScanPhotoInfo | null>(null);
  const [cards, setCards] = useState<BatchScanCard[]>([]);
  const [progress, setProgress] = useState<BatchScanProgress | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [mode, setMode] = useState(initialMode);
  const [isQueueingRemoval, setIsQueueingRemoval] = useState(false);
  const removal = useScanRemoval({ collectionGuid: collection?.guid ?? null, binConfigs: [] });
  const runIdRef = useRef(0);
  const scanPile = useScanPile();
  const pileScope = scanPile.isEnabled && mode === "add" ? scanPile.scope : null;
  const scanGame = pileScope ? scanPile.game : (collection?.game ?? null);

  const updateCard = (key: string, change: Partial<BatchScanCard>) =>
    setCards((current) => current.map((card) => (card.key === key ? { ...card, ...change } : card)));

  const identifyOptions = () => {
    const gameKey = scanGame?.key ?? "";
    return {
      scope: pileScope
        ? { collectionGuid: null, pileScope }
        : { collectionGuid: collection?.guid ?? null },
      matchesNeeded: 1,
      checkBothOrientations: DEFAULT_CHECK_BOTH_ORIENTATIONS,
      preferredOrientation: "upright" as const,
      ocrMode: scanOcrMode(
        orgSettings,
        (OCR_REGIONS_BY_GAME_KEY[gameKey]?.length ?? 0) > 0,
        readsPrintedLanguageEveryScan(
          pileScope ? { matchAllLanguages: pileScope.lang === CARD_SEARCH_ALL_LANGUAGES } : collection,
          gameKey,
        ),
      ),
      gameKey: gameKey || null,
    };
  };

  const identifyBatchCard = async (frame: CapturedFrame, contour: CardContour): Promise<Partial<BatchScanCard>> => {
    const outcome = await identifyCardInFrame(frame, contour, identifyOptions(), DEFAULT_SCAN_REGION);
    const isLowConfidence = Boolean(outcome.matched?.lowConfidenceMatch);
    const foilType = outcome.card
      ? resolveScanFoilType({
          card: outcome.card,
          sessionFoilType: null,
          foilDetection: null,
          fallbackFoilTypes: scanGame?.foilTypes ?? [],
          gameKey: scanGame?.key,
          printedFoilMarker: outcome.matched?.diagnostics.printedFoilMarker,
          isFoilStarDetectionEnabled: orgSettings?.foilStarDetectionEnabled ?? false,
        })
      : null;
    return { status: "done", outcome, correctedCard: null, foilType, included: Boolean(outcome.card) && !isLowConfidence };
  };

  const processPhoto = async (frame: CapturedFrame) => {
    if (!collection && !pileScope) {
      frame.image.dispose();
      return;
    }
    keptFrame.keep(frame);
    const runId = ++runIdRef.current;
    const isCurrentRun = () => runIdRef.current === runId;
    await keptFrame.whileUsing(frame, async () => {
      setCards([]);
      setPhoto({
        uri: await imageToJpegTempFile(frame.image, BATCH_PHOTO_JPEG_QUALITY),
        width: frame.pixels.width,
        height: frame.pixels.height,
      });
      setProgress({ stage: "finding", done: 0, total: 0 });
      const contours = await findCardsInFrame(frame, (done, total) => {
        if (isCurrentRun()) setProgress({ stage: "finding", done, total });
      });
      if (!isCurrentRun()) return;
      const found: BatchScanCard[] = contours.map((contour) => ({
        key: Crypto.randomUUID(),
        contour,
        status: "pending",
        outcome: null,
        correctedCard: null,
        foilType: null,
        included: true,
      }));
      setCards(found);
      for (const [index, card] of found.entries()) {
        if (!isCurrentRun()) return;
        setProgress({ stage: "identifying", done: index, total: found.length });
        updateCard(card.key, { status: "identifying" });
        try {
<<<<<<< HEAD
          const outcome = await identifyCardInFrame(frame, card.contour, options, DEFAULT_SCAN_REGION);
          const hasMatch = Boolean(outcome.card);
          const isLowConfidence = Boolean(outcome.matched?.lowConfidenceMatch);
          const detectedFoilType = outcome.card ? resolveScanFoilType({
            card: outcome.card,
            sessionFoilType: null,
            foilDetection: null,
            fallbackFoilTypes:
              scanGame?.foilTypes ?? [],
            gameKey: scanGame?.key,
            printedFoilMarker: outcome.matched?.diagnostics.printedFoilMarker,
            isFoilStarDetectionEnabled: orgSettings?.foilStarDetectionEnabled ?? false,
                                                                       })
            : null;
          
          if (isCurrentRun()) {
            updateCard(card.key, {
              status: "done",
              outcome,
              foilType: detectedFoilType,
              included: hasMatch && !isLowConfidence,
            });
          }
=======
          const change = await identifyBatchCard(frame, card.contour);
          if (isCurrentRun()) updateCard(card.key, change);
>>>>>>> c848d8061d32489c4e9f046c9fdb538aff9d89a9
        } catch {
          if (isCurrentRun()) updateCard(card.key, { status: "failed" });
        }
      }
      if (isCurrentRun()) setProgress(null);
    });
  };

  const detectCardAgain = async (key: string) => {
    const frame = keptFrame.current();
    const card = cards.find((candidate) => candidate.key === key);
    if (!frame || !card || progress) return;
    const runId = runIdRef.current;
    const isCurrentRun = () => runIdRef.current === runId;
    updateCard(key, { status: "identifying" });
    await keptFrame.whileUsing(frame, async () => {
      try {
        const contour = (await refineCardContour(frame, card.contour)) ?? card.contour;
        if (!isCurrentRun()) return;
        updateCard(key, { contour });
        const change = await identifyBatchCard(frame, contour);
        if (isCurrentRun()) updateCard(key, change);
      } catch {
        if (isCurrentRun()) updateCard(key, { status: "failed" });
      }
    });
  };

  const reset = useCallback(() => {
    runIdRef.current += 1;
    keptFrame.keep(null);
    setPhoto(null);
    setCards([]);
    setProgress(null);
  }, [keptFrame]);

  const toggleIncluded = (key: string) =>
    setCards((current) =>
      current.map((card) =>
        card.key === key && canIncludeBatchScanCard(card, mode === "remove") ? { ...card, included: !card.included } : card,
      ),
    );

  const setFoilType = (key: string, foilType: string | null) =>
    updateCard(key, { foilType });
  
  const correctCard = (key: string, correctedCard: PlayingCard) =>
    setCards((current) =>
      current.map((card) =>
        card.key === key ? {
          ...card, correctedCard, foilType: correctedScanFoilType( correctedCard, {
            isFoil: !!card.foilType, foilType: card.foilType },
             scanGame?.key, ),
      included: true, } : card, ), );

  const matchedScansToRemove = cards.flatMap((card) => {
    const matchedCard = card.correctedCard ?? card.outcome?.card;
    if (!card.included || !matchedCard) return [];
    return [
      {
        matchedCard: { ...matchedCard, distance: card.outcome?.card?.distance ?? 0 },
        alternativeMatches: card.correctedCard ? [] : (card.outcome?.alternativeMatches ?? []),
      },
    ];
  });

  const queueCardsForRemoval = async (): Promise<number> => {
    setIsQueueingRemoval(true);
    try {
      return await removal.replaceQueueWithMatchedScans(matchedScansToRemove);
    } finally {
      setIsQueueingRemoval(false);
    }
  };

  const save = async (): Promise<{ saved: number; failed: number }> => {
    if (!collection && !pileScope) return { saved: 0, failed: 0 };
    setIsSaving(true);
    const scannedAt = Date.now();
    const included = cards.filter(
      (card) => card.included && (card.correctedCard || (pileScope ? card.outcome?.card : card.outcome)),
    );
    const results = await Promise.allSettled(
      included.map((card, index) => {
        const scanId = Crypto.randomUUID();
        const outcome = card.outcome;
        const matchedCard = card.correctedCard ?? outcome?.card ?? null;
        if (matchedCard) {
          const foilType = resolveScanFoilType({
            card: matchedCard,
            sessionFoilType: card.foilType,
            foilDetection: null,
            fallbackFoilTypes: scanGame?.foilTypes ?? [],
            gameKey: scanGame?.key,
            printedFoilMarker: outcome?.matched?.diagnostics.printedFoilMarker,
            isFoilStarDetectionEnabled: false,
          });
          const record: ScannedCard = {
            scanId,
            card: { ...matchedCard, distance: outcome?.card?.distance ?? 0, confidence: outcome?.card?.confidence ?? 1 },
            scannedAt: scannedAt + index,
            capturedImageUrl: outcome?.capturedImageUrl ?? undefined,
            alternativeMatches:
              !card.correctedCard && outcome?.alternativeMatches.length ? outcome.alternativeMatches : undefined,
            lowConfidenceMatch: (!card.correctedCard && outcome?.matched?.lowConfidenceMatch) || undefined,
            corrected: card.correctedCard ? true : undefined,
            vectorizedOn: "web",
            isFoil: foilType != null || undefined,
            foilType: foilType ?? undefined,
            stamp: card.correctedCard
              ? undefined
              : (detectedStampOf(outcome?.matched?.diagnostics.stampDetection) ?? undefined),
          };
          if (pileScope) {
            scanPile.add(scanPileCardOf({ ...record, diagnostics: outcome?.matched?.diagnostics }, pileScope));
            return Promise.resolve({ success: true });
          }
          if (!collection) return Promise.resolve({ success: false });
          return saveCard({
            orgId,
            collectionGuid: collection.guid,
            storageLocationGuid,
            scannedWithSorter: false,
            record: { ...record, diagnostics: outcome?.matched?.diagnostics },
          });
        }
        if (!collection || pileScope) return Promise.resolve({ success: false });
        return saveUnmatched({
          orgId,
          collectionGuid: collection.guid,
          record: {
            scanId,
            scannedAt: scannedAt + index,
            capturedImageUrl: outcome?.capturedImageUrl ?? undefined,
            vectorizedOn: "web",
            diagnostics: outcome?.noMatch?.diagnostics,
            embedding: outcome?.noMatch?.embedding ?? undefined,
          },
        });
      }),
    );
    setIsSaving(false);
    const saved = results.filter((result) => result.status === "fulfilled" && result.value.success).length;
    return { saved, failed: results.length - saved };
  };

  return {
    collection,
    pileScope,
    scanPileGame: scanPile.game,
    scanGame,
    scanDestination,
    storageLocation: storageLocationGuid ? scanDestination.storageLocation : null,
    photo,
    cards,
    progress,
    isSaving,
    mode,
    setMode,
    removal,
    removableCount: matchedScansToRemove.length,
    isQueueingRemoval,
    queueCardsForRemoval,
    processPhoto,
    detectCardAgain: canDetectAgain ? detectCardAgain : null,
    reset,
    toggleIncluded,
    setFoilType,
    correctCard,
    save,
  };
}
