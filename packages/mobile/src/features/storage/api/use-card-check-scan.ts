import { findCardForScan, formatStorageSlot, scanCheckCollectionGuid } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useAutomaticCardScan } from "@/features/scanner/api/use-automatic-card-scan";
import { useCardScanFeedback } from "@/features/scanner/api/use-card-scan-feedback";
import { useActiveOrgId } from "@/hooks/use-org";
import type { CardCheckScan, CardCheckScanInput, CardScanNotice } from "@/lib/interfaces/storage";

export function useCardCheckScan({ source, scanCapture, isActive }: CardCheckScanInput): CardCheckScan {
  const { data: collections } = useQuery(collectionsQueryOptions(useActiveOrgId()));
  const giveFeedback = useCardScanFeedback();
  const latestSourceRef = useRef(source);
  latestSourceRef.current = source;
  const [notice, setNotice] = useState<CardScanNotice | null>(null);
  const noticeIdRef = useRef(0);
  const collectionGuid = scanCheckCollectionGuid(source.cards, source.checkedScanIds);
  const collection = collections?.find((candidate) => candidate.guid === collectionGuid) ?? null;
  const canScan = isActive && collection !== null;

  const showNotice = (next: Omit<CardScanNotice, "noticeId">) => {
    noticeIdRef.current += 1;
    setNotice({ ...next, noticeId: noticeIdRef.current });
    giveFeedback(next.kind === "checked");
  };

  const { isIdentifying, trackLiveCorners, holdStillProgress, scanAgain } = useAutomaticCardScan({
    collection,
    scanCapture,
    isActive: canScan,
    onFailed: () => showNotice({ kind: "failed" }),
    onIdentified: ({ card }) => {
      if (!card) {
        showNotice({ kind: "no-match" });
        return;
      }
      const latest = latestSourceRef.current;
      const match = findCardForScan(latest.cards, latest.checkedScanIds, card);
      if (!match) {
        latest.onNotListed?.(card.name);
        showNotice({ kind: "not-listed", cardName: card.name });
        return;
      }
      if (match.kind === "unchecked") latest.setChecked(match.card.scanId, true);
      showNotice({
        kind: match.kind === "unchecked" ? "checked" : "already-checked",
        cardName: match.card.card.name,
        locationName: match.card.locationName,
        position: formatStorageSlot(match.card.position, match.card.locationBatchSize),
        checkedScanId: match.kind === "unchecked" ? match.card.scanId : undefined,
      });
    },
  });

  return {
    canScan,
    isIdentifying,
    notice,
    trackLiveCorners,
    holdStillProgress,
    scanAgain,
    undoCheck: (scanId) => {
      latestSourceRef.current.setChecked(scanId, false);
      setNotice(null);
    },
  };
}
