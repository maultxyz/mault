import { pendingScanCardsStore } from "@/features/cards/lib/pending-scan-cards-store";
import {
  addCollectionCard,
  addUnmatchedCard,
} from "@/features/collections/api/collections";
import { invalidateCollectionCards } from "@/features/collections/lib/card-page-cache";
import {
  deletePendingScanSave,
  listPendingScanSaves,
  putPendingScanSave,
} from "@/features/scanner/lib/pending-scan-store";
import {
  PENDING_SCAN_SAVES_TOAST_ID,
} from "@/lib/constants/scanner";
import { TOAST_DURATION_MS } from "@/lib/constants/toast";
import type {
  CardSaveResult,
  CardScanSave,
  PendingScanSave,
  PendingScanSaveCallbacks,
  PendingScanSavesContextValue,
  UnmatchedSaveResult,
  UnmatchedScanSave,
} from "@/lib/interfaces/scanner";
import { isImpersonating } from "@/lib/auth/impersonation";
import { toast } from "@/lib/toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { PendingSaveQueue } from "@magic-vault/shared";

const PendingScanSavesContext =
  createContext<PendingScanSavesContextValue | null>(null);

function sendPendingSave(
  save: PendingScanSave,
  isRetry: boolean,
): Promise<CardSaveResult | UnmatchedSaveResult> {
  const options = { deviceGuid: save.deviceGuid, orgId: save.orgId, isRetry };
  return save.kind === "card"
    ? addCollectionCard(save.collectionGuid, save.record, {
        ...options,
        storageLocationGuid: save.storageLocationGuid,
        scannedWithSorter: save.scannedWithSorter,
      })
    : addUnmatchedCard(save.collectionGuid, save.record, options);
}

export function PendingScanSavesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { t } = useTranslation("scanner");
  const queryClient = useQueryClient();
  const [pendingCount, setPendingCount] = useState(0);
  const orphansFlushedRef = useRef(false);
  const toastShownRef = useRef(false);
  const queuedCallbacksRef = useRef(new Map<string, () => void>());
  const [queue] = useState(
    () =>
      new PendingSaveQueue<PendingScanSave, CardSaveResult | UnmatchedSaveResult>(
        {
          keyOf: (save) => save.scanId,
          send: sendPendingSave,
          put: putPendingScanSave,
          remove: deletePendingScanSave,
          onPendingCountChange: (delta) =>
            setPendingCount((count) => count + delta),
          onRetryableFailure: (save, error, wasQueued) => {
            if (!wasQueued) queuedCallbacksRef.current.get(save.scanId)?.();
            console.warn(
              wasQueued
                ? `Retrying save of scan ${save.scanId}:`
                : `Saving scan ${save.scanId} failed, queued:`,
              error,
            );
          },
          onStorageFailure: (save, error) =>
            console.warn(`Could not store scan ${save?.scanId ?? ""}:`, error),
        },
      ),
  );

  useEffect(() => {
    const wakeAll = () => queue.wakeAll();
    window.addEventListener("online", wakeAll);
    return () => window.removeEventListener("online", wakeAll);
  }, [queue]);

  useEffect(() => {
    queue.start();
    return () => queue.stop();
  }, [queue]);

  const submit = useCallback(
    (save: PendingScanSave, callbacks?: PendingScanSaveCallbacks) => {
      const onQueued = callbacks?.onQueued;
      if (onQueued) queuedCallbacksRef.current.set(save.scanId, onQueued);
      return queue
        .submit(save)
        .finally(() => queuedCallbacksRef.current.delete(save.scanId));
    },
    [queue],
  );

  const saveCard = useCallback(
    async (save: CardScanSave, callbacks?: PendingScanSaveCallbacks) => {
      const { scanId, card, isFoil, foilType, stamp, condition } = save.record;
      if (
        !pendingScanCardsStore
          .getSnapshot()
          .some((pendingScanCard) => pendingScanCard.scanId === scanId)
      ) {
        pendingScanCardsStore.add({
          scanId,
          collectionGuid: save.collectionGuid,
          card,
          finish: { isFoil, foilType, stamp },
          condition,
        });
      }
      try {
        const result = (await submit(
          {
            ...save,
            kind: "card",
            scanId,
            queuedAt: Date.now(),
          },
          callbacks,
        )) as CardSaveResult;
        if (result.success) pendingScanCardsStore.markSaved(scanId);
        else pendingScanCardsStore.remove(scanId);
        return result;
      } catch (err) {
        pendingScanCardsStore.remove(scanId);
        throw err;
      }
    },
    [submit],
  );

  const saveUnmatched = useCallback(
    (save: UnmatchedScanSave, callbacks?: PendingScanSaveCallbacks) =>
      submit(
        {
          ...save,
          kind: "unmatched",
          scanId: save.record.scanId,
          queuedAt: Date.now(),
        },
        callbacks,
      ) as Promise<UnmatchedSaveResult>,
    [submit],
  );

  const latestRef = useRef({ t, queryClient });
  latestRef.current = { t, queryClient };

  useEffect(() => {
    if (orphansFlushedRef.current || isImpersonating()) return;
    orphansFlushedRef.current = true;
    void listPendingScanSaves().then((saves) => {
      for (const save of saves) {
        if (queue.isInFlight(save.scanId)) continue;
        const { t, queryClient } = latestRef.current;
        queue
          .retryUntilSettled(save, true)
          .then((result) => {
            if (result.success) {
              void invalidateCollectionCards(queryClient, save.collectionGuid);
              return;
            }
            toast.error(t("pendingScanSaves.rejected.title"), {
              description: result.message,
            });
          })
          .catch((err) => {
            console.error("Failed to save queued scan:", err);
            toast.error(t("pendingScanSaves.rejected.title"), {
              description: t("pendingScanSaves.rejected.description"),
            });
          });
      }
    });
  }, [queue]);

  useEffect(() => {
    if (pendingCount > 0) {
      toastShownRef.current = true;
      toast.loading(t("pendingScanSaves.saving.title", { count: pendingCount }), {
        id: PENDING_SCAN_SAVES_TOAST_ID,
        description: t("pendingScanSaves.saving.description"),
        duration: Infinity,
      });
    } else if (toastShownRef.current) {
      toastShownRef.current = false;
      toast.success(t("pendingScanSaves.saved.title"), {
        id: PENDING_SCAN_SAVES_TOAST_ID,
        description: undefined,
        duration: TOAST_DURATION_MS,
      });
    }
  }, [pendingCount, t]);

  const value = useMemo(
    () => ({ saveCard, saveUnmatched, pendingCount }),
    [saveCard, saveUnmatched, pendingCount],
  );

  return (
    <PendingScanSavesContext value={value}>{children}</PendingScanSavesContext>
  );
}

export function usePendingScanSaves(): PendingScanSavesContextValue {
  const ctx = useContext(PendingScanSavesContext);
  if (!ctx) {
    throw new Error(
      "usePendingScanSaves must be used within PendingScanSavesProvider",
    );
  }
  return ctx;
}
