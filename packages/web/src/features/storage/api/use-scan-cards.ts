import { assertHardwareAllowedWhileImpersonating } from "@/lib/auth/impersonation";
import {
  acquireStream,
  stopMediaStream,
} from "@/features/scanner/lib/camera-stream";
import { acquirePiRelayStream } from "@/features/scanner/lib/pi-camera";
import { loadPiHost } from "@/lib/pi-host";
import { useOrg } from "@/features/companies/api/use-organization";
import { useIdentifyVideoCard } from "@/features/storage/api/use-identify-video-card";
import type {
  ScanCards,
  ScanCardsResult,
  ScanCardsSource,
} from "@/lib/interfaces/storage";
import {
  formatStorageSlot,
  findCardForScan,
  scanCheckCollectionGuid,
} from "@magic-vault/shared";
import { useEffect, useRef, useState } from "react";

export async function acquireStorageScanStream(
  signal?: AbortSignal,
): Promise<MediaStream> {
  assertHardwareAllowedWhileImpersonating();
  const piHost = await loadPiHost();
  if (signal?.aborted)
    throw new DOMException("Camera acquisition cancelled", "AbortError");
  const stream = await (piHost
    ? acquirePiRelayStream()
    : acquireStream(undefined, true));
  if (signal?.aborted) {
    stopMediaStream(stream);
    throw new DOMException("Camera acquisition cancelled", "AbortError");
  }
  signal?.addEventListener("abort", () => stopMediaStream(stream), {
    once: true,
  });
  return stream;
}

export function useScanCards(source: ScanCardsSource): ScanCards {
  const { activeOrg } = useOrg();
  const [result, setResult] = useState<ScanCardsResult | null>(null);
  const resultId = useRef(0);
  const latestSource = useRef(source);
  latestSource.current = source;
  const scanCollectionGuid = scanCheckCollectionGuid(
    source.cards,
    source.checkedScanIds,
  );

  useEffect(() => setResult(null), [activeOrg?.id]);

  const showResult = (next: Omit<ScanCardsResult, "resultId">) => {
    resultId.current += 1;
    setResult({ ...next, resultId: resultId.current });
  };

  const { isScanning, scanVideoFrame } = useIdentifyVideoCard({
    collectionGuid: scanCollectionGuid,
    onFailed: () => showResult({ kind: "failed" }),
    onIdentified: ({ card }) => {
      if (!card) {
        showResult({ kind: "no-match" });
        return;
      }
      const latest = latestSource.current;
      const match = findCardForScan(latest.cards, latest.checkedScanIds, card);
      if (!match) {
        latest.onNotListed?.(card.name);
        showResult({ kind: "not-listed", cardName: card.name });
        return;
      }
      if (match.kind === "unchecked")
        latest.setChecked(match.card.scanId, true);
      showResult({
        kind: match.kind === "unchecked" ? "checked" : "already-checked",
        cardName: match.card.card.name,
        locationName: match.card.locationName,
        position: formatStorageSlot(
          match.card.position,
          match.card.locationBatchSize,
        ),
      });
    },
  });

  return {
    canScan: !!scanCollectionGuid,
    isScanning,
    result,
    scanVideoFrame,
  };
}
