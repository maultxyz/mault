import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { useCollections } from "@/features/collections/api/use-collections";
import { drawPiRelayFrame } from "@/features/scanner/lib/pi-camera";
import {
  SCAN_IMAGE_IMPORT_CHECK_BOTH_ORIENTATIONS,
  SCAN_IMAGE_IMPORT_MATCHES_NEEDED,
} from "@/lib/constants/scanner";
import type { IdentifyVideoCard, IdentifyVideoCardInput } from "@/lib/interfaces/storage";
import { OCR_REGIONS_BY_GAME_KEY, readsPrintedLanguageEveryScan, scanOcrMode } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

export function useIdentifyVideoCard({
  collectionGuid,
  onIdentified,
  onFailed,
}: IdentifyVideoCardInput): IdentifyVideoCard {
  const { activeOrg } = useOrg();
  const { collections } = useCollections();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const [isScanning, setIsScanning] = useState(false);
  const runId = useRef(0);
  const mounted = useRef(true);
  const scanning = useRef(false);
  const scope = `${activeOrg?.id ?? ""}:${collectionGuid ?? ""}`;
  const latestScope = useRef(scope);
  latestScope.current = scope;

  useEffect(() => {
    runId.current++;
    mounted.current = true;
    scanning.current = false;
    setIsScanning(false);
    return () => {
      mounted.current = false;
    };
  }, [scope]);

  const scanVideoFrame = async (video: HTMLVideoElement, canvas: HTMLCanvasElement) => {
    if (!collectionGuid || scanning.current) return;
    const capturedScope = scope;
    const capturedStream = video.srcObject;
    const currentRun = ++runId.current;
    const isCurrent = () =>
      mounted.current &&
      currentRun === runId.current &&
      latestScope.current === capturedScope &&
      video.srcObject === capturedStream;
    const drawFrame = () => {
      if (!isCurrent()) return false;
      if (drawPiRelayFrame(capturedStream as MediaStream | null, canvas)) return true;
      if (!video.videoWidth || !video.videoHeight) return false;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      return true;
    };
    const scanCollection = collections.find((collection) => collection.guid === collectionGuid);
    const gameKey = scanCollection?.game?.key ?? "";
    if (!drawFrame()) return;
    scanning.current = true;
    setIsScanning(true);
    try {
      const { searchCardImageWithConsensus } = await import("@/features/scanner/lib/card-image-search");
      if (!isCurrent()) return;
      const outcome = await searchCardImageWithConsensus(
        canvas,
        () => {
          drawFrame();
        },
        null,
        { collectionGuid },
        scanOcrMode(
          orgSettings,
          (OCR_REGIONS_BY_GAME_KEY[gameKey]?.length ?? 0) > 0,
          readsPrintedLanguageEveryScan(scanCollection, gameKey),
        ),
        SCAN_IMAGE_IMPORT_MATCHES_NEEDED,
        SCAN_IMAGE_IMPORT_CHECK_BOTH_ORIENTATIONS,
        gameKey || undefined,
      );
      if (!isCurrent()) return;
      await onIdentified(outcome, isCurrent);
    } catch {
      if (isCurrent()) onFailed();
    } finally {
      if (currentRun === runId.current) {
        scanning.current = false;
        if (mounted.current) setIsScanning(false);
      }
    }
  };

  return { isScanning, scanVideoFrame };
}
