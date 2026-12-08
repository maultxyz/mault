import { onlineManager, useQueryClient } from "@tanstack/react-query";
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
import { AppState } from "react-native";
import { addScannedCardToCardCaches, invalidateAfterScanSave } from "@/features/collections/api/collection-cards";
import { unmatchedCardsQueryOptions } from "@/features/collections/api/unmatched-cards";
import { sendScanSave } from "@/features/scanner/api/scan-saves";
import {
  deletePendingSave,
  listPendingSaves,
  putPendingSave,
} from "@/features/scanner/lib/pending-store";
import type {
  CardSaveResult,
  PendingSaveCallbacks,
  PendingSavesContextValue,
  PendingScanSave,
} from "@/lib/interfaces/scanner";
import { PendingSaveQueue } from "@magic-vault/shared";
import { getSessionSnapshot, useSession } from "@/lib/auth/session";

const PendingSavesContext = createContext<PendingSavesContextValue | null>(null);

export function PendingSavesProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [pendingCount, setPendingCount] = useState(0);
  const queuedCallbacksRef = useRef(new Map<string, () => void>());
  const [queue] = useState(
    () =>
      new PendingSaveQueue<PendingScanSave, CardSaveResult>({
        keyOf: (save) => save.key,
        send: sendScanSave,
        put: putPendingSave,
        remove: deletePendingSave,
        onPendingCountChange: (delta) => setPendingCount((count) => count + delta),
        onRetryableFailure: (save, _error, wasQueued) => {
          if (!wasQueued) queuedCallbacksRef.current.get(save.key)?.();
        },
        onStorageFailure: (save, error) =>
          console.warn(`[PendingSaves] could not store scan ${save?.key ?? ""}`, error),
      }),
  );

  useEffect(() => {
    queue.start();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") queue.wakeAll();
    });
    const unsubscribeFromOnlineState = onlineManager.subscribe((isOnline) => {
      if (isOnline) queue.wakeAll();
    });
    return () => {
      queue.stop();
      subscription.remove();
      unsubscribeFromOnlineState();
    };
  }, [queue]);

  const invalidateAfterSave = useCallback(
    (save: PendingScanSave) => {
      invalidateAfterScanSave(queryClient, save.collectionGuid);
      if (save.kind === "unmatched") {
        void queryClient.invalidateQueries({ queryKey: unmatchedCardsQueryOptions(save.collectionGuid).queryKey });
      }
    },
    [queryClient],
  );

  const submit = useCallback(
    async (save: PendingScanSave, callbacks?: PendingSaveCallbacks): Promise<CardSaveResult> => {
      const onQueued = callbacks?.onQueued;
      if (onQueued) queuedCallbacksRef.current.set(save.key, onQueued);
      const result = await queue.submit(save).finally(() => queuedCallbacksRef.current.delete(save.key));
      if (result.success && save.kind === "card") {
        addScannedCardToCardCaches(queryClient, save.collectionGuid, save.record);
      }
      invalidateAfterSave(save);
      return result;
    },
    [invalidateAfterSave, queryClient, queue],
  );

  const saveCard = useCallback<PendingSavesContextValue["saveCard"]>(
    (save, callbacks) =>
      submit(
        {
          ...save,
          kind: "card",
          key: save.record.scanId,
          userId: getSessionSnapshot().user?.id,
          attempts: 0,
        },
        callbacks,
      ),
    [submit],
  );

  const saveUnmatched = useCallback<PendingSavesContextValue["saveUnmatched"]>(
    (save, callbacks) =>
      submit(
        {
          ...save,
          kind: "unmatched",
          key: save.record.scanId,
          userId: getSessionSnapshot().user?.id,
          attempts: 0,
        },
        callbacks,
      ),
    [submit],
  );

  const signedInUserId = useSession().user?.id;

  useEffect(() => {
    if (!signedInUserId) return;
    for (const save of listPendingSaves()) {
      if (save.userId && save.userId !== signedInUserId) continue;
      if (queue.isInFlight(save.key)) continue;
      void queue
        .retryUntilSettled(save, true)
        .then(() => invalidateAfterSave(save))
        .catch(() => {});
    }
  }, [invalidateAfterSave, queue, signedInUserId]);

  const value = useMemo(
    () => ({ pendingCount, saveCard, saveUnmatched }),
    [pendingCount, saveCard, saveUnmatched],
  );

  return <PendingSavesContext.Provider value={value}>{children}</PendingSavesContext.Provider>;
}

export function usePendingSaves(): PendingSavesContextValue {
  const context = useContext(PendingSavesContext);
  if (!context) throw new Error("usePendingSaves must be used inside PendingSavesProvider");
  return context;
}
