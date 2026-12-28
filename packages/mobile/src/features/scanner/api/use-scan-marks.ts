import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { conditionRequestFields } from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { invalidateCollectionCards, updateCollectionCard } from "@/features/collections/api/collection-cards";
import type { HeldScanMark, ScanFeedEntry, ScanMark, ScanMarkFields, ScanMarksInputs } from "@/lib/interfaces/scanner";

function markedFields({ condition, cardmarketCondition, foilType }: ScanMark): ScanMarkFields {
  return {
    ...(condition ? { condition, cardmarketCondition } : {}),
    ...(foilType !== undefined ? { isFoil: foilType !== null, foilType: foilType ?? undefined } : {}),
  };
}

function fieldsBeforeMark(entry: ScanFeedEntry, { condition, foilType }: ScanMark): ScanMarkFields {
  return {
    ...(condition ? { condition: entry.condition, cardmarketCondition: entry.cardmarketCondition } : {}),
    ...(foilType !== undefined ? { isFoil: entry.isFoil, foilType: entry.foilType } : {}),
  };
}

export function useScanMarks({ feed, updateFeedEntry, replacePileCard }: ScanMarksInputs) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const heldMarksRef = useRef(new Map<string, HeldScanMark>());
  const lastSendRef = useRef<Promise<void>>(Promise.resolve());

  const sendMark = useCallback(
    (collectionGuid: string, scanId: string, { mark, previous }: HeldScanMark) => {
      lastSendRef.current = lastSendRef.current.then(async () => {
        try {
          await updateCollectionCard(collectionGuid, scanId, {
            ...(mark.condition
              ? conditionRequestFields({ condition: mark.condition, cardmarketCondition: mark.cardmarketCondition ?? null })
              : {}),
            ...(mark.foilType !== undefined ? { isFoil: mark.foilType !== null, foilType: mark.foilType } : {}),
          });
          invalidateCollectionCards(queryClient, collectionGuid);
        } catch {
          updateFeedEntry(scanId, previous);
          showToast({ message: t("scan.panel.markFailed"), tone: "destructive" });
        }
      });
    },
    [queryClient, showToast, t, updateFeedEntry],
  );

  useEffect(() => {
    for (const [scanId, held] of heldMarksRef.current) {
      const entry = feed.find((candidate) => candidate.scanId === scanId);
      if (entry?.saveState === "saving" || entry?.saveState === "queued") continue;
      heldMarksRef.current.delete(scanId);
      if (entry?.saveState === "saved" && entry.collectionGuid) sendMark(entry.collectionGuid, scanId, held);
    }
  }, [feed, sendMark]);

  return useCallback(
    (entry: ScanFeedEntry, mark: ScanMark) => {
      const { scanId, saveState, collectionGuid } = entry;
      const previous = fieldsBeforeMark(entry, mark);
      updateFeedEntry(scanId, markedFields(mark));
      if (saveState === "inPile") {
        replacePileCard(scanId, markedFields(mark));
        return;
      }
      if (saveState === "saved" && collectionGuid) {
        sendMark(collectionGuid, scanId, { mark, previous });
        return;
      }
      const held = heldMarksRef.current.get(scanId);
      heldMarksRef.current.set(scanId, {
        mark: { ...held?.mark, ...mark },
        previous: { ...previous, ...held?.previous },
      });
    },
    [replacePileCard, sendMark, updateFeedEntry],
  );
}
