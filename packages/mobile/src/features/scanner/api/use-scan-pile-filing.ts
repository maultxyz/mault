import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import {
  defaultScanPileCollectionGuid,
  fileScanPile,
  scanPileCollectionsFor,
  scanPileFilingOutcomeOf,
  scanPileGroupKey,
  scanPileLanguageGroups,
  scanPileSaveRecord,
  type ScanPileCard,
  type ScanPileFilingOutcome,
  type ScanPileFilingResult,
} from "@magic-vault/shared";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { usePendingSaves } from "@/features/scanner/api/use-pending-saves";
import { useScanDestination } from "@/features/scanner/api/use-scan-destination";
import {
  readScanPileFilingChoicesByOrgId,
  saveScanPileFilingChoices,
  scanPileImageDataUrl,
  subscribeToScanPileFilingChoices,
} from "@/features/scanner/lib/scan-pile-store";
import { useActiveOrgId } from "@/hooks/use-org";
import { EMPTY_SCAN_PILE_FILING_CHOICES } from "@/lib/constants/scan-pile";
import type {
  ScanPileFilingGroup,
  ScanPileFilingProgress,
  ScanPileFilingState,
  ScanPileState,
} from "@/lib/interfaces/scanner";

export function useScanPileFiling(pile: ScanPileState): ScanPileFilingState {
  const orgId = useActiveOrgId();
  const { collections } = useScanTarget();
  const { saveCard } = usePendingSaves();
  const { canStore, storageLocations } = useScanDestination();
  const choicesByOrgId = useSyncExternalStore(subscribeToScanPileFilingChoices, readScanPileFilingChoicesByOrgId);
  const choices = (orgId ? choicesByOrgId[orgId] : undefined) ?? EMPTY_SCAN_PILE_FILING_CHOICES;
  const [progress, setProgress] = useState<ScanPileFilingProgress | null>(null);

  const groups = useMemo<ScanPileFilingGroup[]>(
    () =>
      scanPileLanguageGroups(pile.cards).map((group) => ({
        ...group,
        collections: scanPileCollectionsFor(collections, group.gameKey, group.lang),
        collectionGuid: defaultScanPileCollectionGuid(
          collections,
          group.gameKey,
          group.lang,
          choices.collectionGuidsByGameLang[scanPileGroupKey(group.gameKey, group.lang)] ?? null,
        ),
      })),
    [choices.collectionGuidsByGameLang, collections, pile.cards],
  );
  const storageLocationGuid =
    canStore && storageLocations.some((location) => location.guid === choices.storageLocationGuid)
      ? choices.storageLocationGuid
      : null;

  const setCollectionGuid = useCallback(
    (gameKey: string, lang: string, collectionGuid: string) => {
      if (!orgId) return;
      saveScanPileFilingChoices(orgId, {
        ...choices,
        collectionGuidsByGameLang: {
          ...choices.collectionGuidsByGameLang,
          [scanPileGroupKey(gameKey, lang)]: collectionGuid,
        },
      });
    },
    [choices, orgId],
  );
  const setStorageLocationGuid = useCallback(
    (nextStorageLocationGuid: string | null) => {
      if (orgId) saveScanPileFilingChoices(orgId, { ...choices, storageLocationGuid: nextStorageLocationGuid });
    },
    [choices, orgId],
  );

  const fileCardInto = useCallback(
    async (card: ScanPileCard, collectionGuid: string): Promise<ScanPileFilingOutcome> => {
      const record = scanPileSaveRecord(card);
      const capturedImageUrl = await scanPileImageDataUrl(record.capturedImageUrl);
      return new Promise((resolve) => {
        saveCard(
          {
            orgId,
            collectionGuid,
            storageLocationGuid: storageLocationGuid ?? undefined,
            scannedWithSorter: false,
            record: { ...record, capturedImageUrl },
          },
          { onQueued: () => resolve({ kind: "filed" }) },
        )
          .then((result) => resolve(scanPileFilingOutcomeOf(result)))
          .catch(() => resolve({ kind: "stopped", reason: "failed" }));
      });
    },
    [orgId, saveCard, storageLocationGuid],
  );

  const file = useCallback(async (): Promise<ScanPileFilingResult> => {
    const total = groups.reduce((sum, group) => sum + group.cards.length, 0);
    let filed = 0;
    setProgress({ filed, total });
    const filedScanIds: string[] = [];
    try {
      for (const group of groups) {
        const collectionGuid = group.collectionGuid;
        if (!collectionGuid) return { filedScanIds, stopReason: "collectionUnavailable" };
        const result = await fileScanPile({
          cards: group.cards,
          fileCard: (card) => fileCardInto(card, collectionGuid),
          onCardFiled: (card) => {
            pile.remove([card.scanId]);
            filed += 1;
            setProgress({ filed, total });
          },
        });
        filedScanIds.push(...result.filedScanIds);
        if (result.stopReason) return { filedScanIds, stopReason: result.stopReason };
      }
      return { filedScanIds, stopReason: null };
    } finally {
      setProgress(null);
    }
  }, [fileCardInto, groups, pile]);

  return {
    groups,
    storageLocationGuid,
    canStore,
    storageLocations,
    setCollectionGuid,
    setStorageLocationGuid,
    canFile: groups.length > 0 && groups.every((group) => group.collectionGuid != null) && progress == null,
    progress,
    file,
  };
}
