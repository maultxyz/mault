import {
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_MATCHES_NEEDED,
  DEFAULT_SCAN_REGION,
  OCR_REGIONS_BY_GAME_KEY,
  readsPrintedLanguageEveryScan,
  scanOcrMode,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useHandScanCapture } from "@/features/scanner/api/use-hand-scan-capture";
import { liveImageToCapturedFrame } from "@/features/scanner/lib/frame";
import { identifyCard } from "@/features/scanner/lib/identify";
import { useActiveOrgId } from "@/hooks/use-org";
import type {
  AutomaticCardScan,
  AutomaticCardScanInput,
  CapturedFrame,
  HandScanCaptureEvent,
} from "@/lib/interfaces/scanner";

export function useAutomaticCardScan(input: AutomaticCardScanInput): AutomaticCardScan {
  const { scanCapture, isActive } = input;
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(useActiveOrgId()));
  const latestRef = useRef(input);
  latestRef.current = input;
  const [isIdentifying, setIsIdentifying] = useState(false);
  const isIdentifyingRef = useRef(false);
  const lastCardIdRef = useRef<string | null>(null);

  const scan = async ({ liveFrame, expectsDifferentCard, context }: HandScanCaptureEvent) => {
    const { collection } = latestRef.current;
    if (!collection || isIdentifyingRef.current) {
      liveFrame?.image.dispose();
      return;
    }
    const gameKey = collection.game?.key ?? "";
    let unusedLiveFrame = liveFrame;
    let capturedFrame: CapturedFrame | null = null;
    const takeFrame = async () => {
      const settledFrame = unusedLiveFrame;
      unusedLiveFrame = null;
      capturedFrame = await (settledFrame
        ? liveImageToCapturedFrame(settledFrame.image, settledFrame.detection)
        : scanCapture.capture());
      return capturedFrame;
    };
    isIdentifyingRef.current = true;
    setIsIdentifying(true);
    try {
      const outcome = await identifyCard(
        takeFrame,
        {
          scope: { collectionGuid: collection.guid },
          matchesNeeded: DEFAULT_MATCHES_NEEDED,
          checkBothOrientations: DEFAULT_CHECK_BOTH_ORIENTATIONS,
          preferredOrientation: "upright",
          ocrMode: scanOcrMode(
            orgSettings,
            (OCR_REGIONS_BY_GAME_KEY[gameKey]?.length ?? 0) > 0,
            readsPrintedLanguageEveryScan(collection, gameKey),
          ),
          gameKey: gameKey || null,
        },
        DEFAULT_SCAN_REGION,
      );
      const cardId = outcome.card?.id ?? null;
      const isGlareOnLastCard = expectsDifferentCard && cardId !== null && cardId === lastCardIdRef.current;
      if (isGlareOnLastCard) return;
      lastCardIdRef.current = cardId;
      await latestRef.current.onIdentified(outcome, context);
    } catch {
      latestRef.current.onFailed();
    } finally {
      unusedLiveFrame?.image.dispose();
      (capturedFrame as CapturedFrame | null)?.image.dispose();
      isIdentifyingRef.current = false;
      setIsIdentifying(false);
    }
  };

  const { trackLiveCorners, holdStillProgress } = useHandScanCapture({
    isActive,
    tracksCards: true,
    capturesVideoFrames: scanCapture.capturesVideoFrames,
    isReady: () => latestRef.current.isActive && !isIdentifyingRef.current,
    canQueue: () => latestRef.current.isActive,
    captureContext: input.captureContext,
    onCapture: (event) => void scan(event),
  });

  return {
    isIdentifying,
    trackLiveCorners,
    holdStillProgress,
    scanAgain: () =>
      void scan({
        liveFrame: null,
        expectsDifferentCard: false,
        context: latestRef.current.captureContext?.() ?? "",
      }),
  };
}
