import { resetPiScanScope } from "@/features/scanner/lib/pi-scan-store";
import { recordSessionInits } from "@/lib/session-init-registry";
import { RASPBERRY_PIS_QUERY_KEY } from "@/lib/constants/raspberry-pis";
import { SORTER_LINKS_QUERY_KEY } from "@/lib/constants/query";
import { useOrg } from "@/features/companies/api/use-organization";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { businessKeys } from "@/features/business/api/business";
import { collectionCardsKeys } from "@/features/collections/api/collection-cards";
import { refreshIntakeQueriesAfterCollectionsChange } from "@/features/business/lib/intake-live-refresh";
import { setBinPickListInCache } from "@/features/bins/api/use-pick-list";
import { cardReservationsKeys } from "@/features/card-reservations/api/card-reservations";
import { createAppStreamSource, watchCollectionsOnAppStream } from "@/lib/api/stream";
import { useAuthSession } from "@/lib/auth";
import { DEFAULT_SYNC_STATE, isBrowserSaveLog } from "@/lib/constants/admin";
import type {
  ScanLockInfo,
  SessionViewer,
  AppStreamSourceContextValue,
  CollectionLocksContextValue,
} from "@/lib/interfaces/collections";
import {
  applyMachineStatus,
  dropMachineStatus,
  replaceMachineStatuses,
} from "@/features/machines/lib/machine-status-store";
import {
  DEPLOY_STATUS_EVENT,
  MACHINES_INIT_EVENT,
  MACHINE_REMOVED_EVENT,
  MACHINE_STATUS_EVENT,
  TRADE_OFFERS_CHANGED_EVENT,
  ORDERS_CHANGED_EVENT,
  PICK_LIST_CHANGED_EVENT,
  type PickList,
  CARD_RESERVATIONS_CHANGED_EVENT,
  MY_CARD_RESERVATIONS_CHANGED_EVENT,
  MY_TRADE_OFFERS_CHANGED_EVENT,
  type CardReservationsChangedEvent,
  type CollectionsChangedEvent,
  SCAN_SAVE_COLLECTIONS_REFRESH_MS,
  type TradeOffersChangedEvent,
  type DeployNotice,
  type MachineStatus,
  type SyncState,
} from "@magic-vault/shared";
import {
  OUTGOING_TRADE_OFFERS_QUERY_KEY,
  TRADE_OFFERS_QUERY_KEY,
} from "@/lib/constants/trade-offers";
import { MY_CARD_RESERVATIONS_QUERY_KEY } from "@/lib/constants/card-reservations";
import i18n from "@/lib/i18n";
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
} from "react";
import {
  APP_STREAM_GUID_DEBOUNCE_MS,
  APP_STREAM_READY_WAIT_MS,
  ORG_OVERVIEW_REFRESH_MS,
} from "@/lib/constants/timing";
import {
  ORG_OVERVIEW_QUERY_KEY,
  WIDGET_SUMMARY_QUERY_KEY,
} from "@/lib/constants/home";
import {
  createKeyedRefreshThrottle,
  ORDER_PICK_PROGRESS_REFRESH_KEY,
  ORDER_PICK_PROGRESS_REFRESH_MS,
  ORG_CARD_STATS_REFRESHED_EVENT,
  PRICES_CHANGED_EVENT,
  SORTERS_CHANGED_EVENT,
  STREAM_READY_EVENT,
  streamReconnectDelayMs,
  type OrdersChangedEvent,
  type StreamReadyEvent,
} from "@magic-vault/shared";

const throttleScanSaveCollectionsRefresh = createKeyedRefreshThrottle(
  SCAN_SAVE_COLLECTIONS_REFRESH_MS,
);

const throttleOrgOverviewRefresh = createKeyedRefreshThrottle(
  ORG_OVERVIEW_REFRESH_MS,
);

const throttleOrderPickProgressRefresh = createKeyedRefreshThrottle(
  ORDER_PICK_PROGRESS_REFRESH_MS,
);

const AppStreamSourceContext = createContext<AppStreamSourceContextValue>({
  eventSource: null,
  watchCollection: () => () => {},
});
const CollectionLocksContext = createContext<CollectionLocksContextValue>({
  locks: {},
  currentUserId: undefined,
});
const LiveSessionCountsContext = createContext<Record<string, number>>({});
const SessionViewersContext = createContext<Record<string, SessionViewer[]>>(
  {},
);
const SyncStateContext = createContext<SyncState>(DEFAULT_SYNC_STATE);
const DeployNoticeContext = createContext<DeployNotice | null>(null);

export function AppStreamProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { data: sessionData } = useAuthSession();
  const session = sessionData as { user?: { id?: string } } | null;
  const currentUserId = session?.user?.id;
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id ?? null;
  useEffect(() => resetPiScanScope(orgId), [orgId]);
  useEffect(() => replaceMachineStatuses([]), [orgId]);

  const [eventSource, setEventSource] = useState<EventSource | null>(null);
  const [streamId, setStreamId] = useState<string | null>(null);
  const [streamSetupAttempt, setStreamSetupAttempt] = useState(0);
  const failedStreamAttempts = useRef(0);
  const [locks, setLocks] = useState<Record<string, ScanLockInfo>>({});
  const [liveCounts, setLiveCounts] = useState<Record<string, number>>({});
  const [viewersByGuid, setViewersByGuid] = useState<
    Record<string, SessionViewer[]>
  >({});
  const [syncState, setSyncState] = useState<SyncState>(DEFAULT_SYNC_STATE);
  const [deployNotice, setDeployNotice] = useState<DeployNotice | null>(null);

  const refCounts = useRef(new Map<string, number>());
  const [guidsKey, setGuidsKey] = useState("");
  const latestGuidsKey = useRef("");
  const guidsKeyOnStream = useRef("");
  const latestWatchRequest = useRef<Promise<unknown>>(Promise.resolve());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleGuidsUpdate = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      latestGuidsKey.current = Array.from(refCounts.current.keys()).sort().join(",");
      setGuidsKey(latestGuidsKey.current);
    }, APP_STREAM_GUID_DEBOUNCE_MS);
  }, []);

  const watchCollection = useCallback(
    (guid: string) => {
      refCounts.current.set(guid, (refCounts.current.get(guid) ?? 0) + 1);
      scheduleGuidsUpdate();
      return () => {
        const n = (refCounts.current.get(guid) ?? 1) - 1;
        if (n <= 0) refCounts.current.delete(guid);
        else refCounts.current.set(guid, n);
        scheduleGuidsUpdate();
      };
    },
    [scheduleGuidsUpdate],
  );

  useEffect(() => {
    if (!orgId) return;

    let cancelled = false;
    let setupRetryTimer: ReturnType<typeof setTimeout> | null = null;
    const watchGuids = latestGuidsKey.current ? latestGuidsKey.current.split(",") : [];
    guidsKeyOnStream.current = latestGuidsKey.current;
    const reconnectAfterDelay = (isRefused: boolean) => {
      if (cancelled || setupRetryTimer) return;
      setupRetryTimer = setTimeout(
        () => setStreamSetupAttempt((attempt) => attempt + 1),
        streamReconnectDelayMs(failedStreamAttempts.current++, isRefused),
      );
    };

    createAppStreamSource(orgId, watchGuids)
      .then((es) => {
        if (cancelled) {
          es.close();
          return;
        }
        recordSessionInits(es, watchGuids);

        es.addEventListener("open", () => {
          failedStreamAttempts.current = 0;
        });
        es.addEventListener(STREAM_READY_EVENT, (e) => {
          setStreamId((JSON.parse((e as MessageEvent).data) as StreamReadyEvent).streamId);
        });
        es.addEventListener("error", () => {
          const isRefused = es.readyState === EventSource.CLOSED;
          es.close();
          setStreamId(null);
          reconnectAfterDelay(isRefused);
        });

        const refreshMyTradeOffers = () =>
          queryClient.invalidateQueries({ queryKey: [OUTGOING_TRADE_OFFERS_QUERY_KEY] });
        const refreshMyCardReservations = () =>
          queryClient.invalidateQueries({ queryKey: [MY_CARD_RESERVATIONS_QUERY_KEY] });
        const refreshSorters = () => {
          queryClient.invalidateQueries({ queryKey: [SORTER_LINKS_QUERY_KEY] });
          queryClient.invalidateQueries({ queryKey: businessKeys.fleet(orgId) });
        };
        es.addEventListener(SORTERS_CHANGED_EVENT, refreshSorters);
        if (streamSetupAttempt > 0) {
          es.addEventListener("open", () => {
            refreshSorters();
            refreshMyTradeOffers();
            refreshMyCardReservations();
            queryClient.invalidateQueries({ queryKey: [RASPBERRY_PIS_QUERY_KEY] });
            queryClient.invalidateQueries({ queryKey: businessKeys.intakeRoot() });
          });
        }
        es.addEventListener(MY_TRADE_OFFERS_CHANGED_EVENT, refreshMyTradeOffers);
        es.addEventListener(MY_CARD_RESERVATIONS_CHANGED_EVENT, refreshMyCardReservations);

        es.addEventListener(MACHINES_INIT_EVENT, (e) => {
          const data = JSON.parse((e as MessageEvent).data) as {
            machines: MachineStatus[];
          };
          replaceMachineStatuses(data.machines);
        });
        es.addEventListener(MACHINE_STATUS_EVENT, (e) => {
          applyMachineStatus(
            JSON.parse((e as MessageEvent).data) as MachineStatus,
          );
        });
        es.addEventListener(MACHINE_REMOVED_EVENT, (e) => {
          const data = JSON.parse((e as MessageEvent).data) as {
            machineId: string;
          };
          dropMachineStatus(data.machineId);
        });
        es.addEventListener("lock_init", (e) => {
          const { locks: initial } = JSON.parse((e as MessageEvent).data) as {
            locks: Record<string, ScanLockInfo>;
          };
          setLocks(initial);
        });
        es.addEventListener("lock_acquired", (e) => {
          const { guid, userId, displayName } = JSON.parse(
            (e as MessageEvent).data,
          ) as { guid: string; userId: string; displayName: string };
          setLocks((prev) => ({
            ...prev,
            [guid]: {
              userId,
              displayName,
              expiresAt: Date.now() + 5 * 60 * 1000,
            },
          }));
        });
        es.addEventListener("lock_released", (e) => {
          const { guid } = JSON.parse((e as MessageEvent).data) as {
            guid: string;
          };
          setLocks((prev) => {
            const next = { ...prev };
            delete next[guid];
            return next;
          });
        });

        es.addEventListener("live_init", (e) => {
          const { counts, viewers } = JSON.parse((e as MessageEvent).data) as {
            counts: Record<string, number>;
            viewers: Record<string, SessionViewer[]>;
          };
          setLiveCounts(counts);
          setViewersByGuid(viewers);
        });
        es.addEventListener("live_count", (e) => {
          const { guid, count } = JSON.parse((e as MessageEvent).data) as {
            guid: string;
            count: number;
          };
          setLiveCounts((prev) => {
            if (count <= 0) {
              const next = { ...prev };
              delete next[guid];
              return next;
            }
            return { ...prev, [guid]: count };
          });
        });
        es.addEventListener("session_viewers", (e) => {
          const { guid, viewers } = JSON.parse((e as MessageEvent).data) as {
            guid: string;
            viewers: SessionViewer[];
          };
          setViewersByGuid((prev) => {
            if (viewers.length === 0) {
              const next = { ...prev };
              delete next[guid];
              return next;
            }
            return { ...prev, [guid]: viewers };
          });
        });
        es.addEventListener(TRADE_OFFERS_CHANGED_EVENT, (e) => {
          const changed = JSON.parse(
            (e as MessageEvent).data,
          ) as TradeOffersChangedEvent;
          queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
          if (changed.createdOffer) {
            toast.info(
              i18n.t("common:tradeOffers.newOfferToast", {
                name: changed.createdOffer.guestName,
              }),
            );
          }
        });
        es.addEventListener(CARD_RESERVATIONS_CHANGED_EVENT, (e) => {
          const changed = JSON.parse(
            (e as MessageEvent).data,
          ) as CardReservationsChangedEvent;
          queryClient.invalidateQueries({ queryKey: cardReservationsKeys.root() });
          queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
          queryClient.invalidateQueries({ queryKey: businessKeys.overview(orgId) });
          queryClient.invalidateQueries({ queryKey: businessKeys.salesRoot() });
          queryClient.invalidateQueries({ queryKey: businessKeys.buyPerformanceRoot() });
          queryClient.invalidateQueries({ queryKey: businessKeys.inventoryMargin(orgId) });
          if (changed.createdReservation) {
            toast.info(
              i18n.t("common:reservations.newReservationToast", {
                name: changed.createdReservation.guestName,
                card: changed.createdReservation.cardNames[0] ?? "",
                count: changed.createdReservation.cardNames.length,
              }),
            );
          }
        });
        es.addEventListener(ORDERS_CHANGED_EVENT, (e) => {
          const changed = JSON.parse((e as MessageEvent).data || "{}") as OrdersChangedEvent;
          if (changed.onlyPickProgress) {
            throttleOrderPickProgressRefresh(ORDER_PICK_PROGRESS_REFRESH_KEY, () => {
              void queryClient.invalidateQueries({ queryKey: businessKeys.ordersRoot() });
            });
            return;
          }
          queryClient.invalidateQueries({ queryKey: businessKeys.ordersRoot() });
          queryClient.invalidateQueries({ queryKey: businessKeys.overview(orgId) });
          queryClient.invalidateQueries({ queryKey: businessKeys.salesRoot() });
          queryClient.invalidateQueries({ queryKey: businessKeys.buyPerformanceRoot() });
          queryClient.invalidateQueries({ queryKey: businessKeys.inventoryMargin(orgId) });
        });
        es.addEventListener(PICK_LIST_CHANGED_EVENT, (e) => {
          const { binGuid, pickList } = JSON.parse(
            (e as MessageEvent).data,
          ) as { binGuid: string; pickList: PickList | null };
          if (binGuid) setBinPickListInCache(queryClient, binGuid, pickList);
        });
        es.addEventListener("collections_changed", (e) => {
          const refreshCollections = () =>
            void queryClient.invalidateQueries({
              queryKey: collectionsQueryOptions.queryKey,
              exact: true,
            });
          const changed = JSON.parse(
            (e as MessageEvent).data,
          ) as CollectionsChangedEvent;
          if (changed.onlyScanSaves) {
            throttleScanSaveCollectionsRefresh(orgId, refreshCollections);
          } else {
            refreshCollections();
          }
          refreshIntakeQueriesAfterCollectionsChange(queryClient, changed);
          throttleOrgOverviewRefresh(orgId, () => {
            void queryClient.invalidateQueries({
              queryKey: [ORG_OVERVIEW_QUERY_KEY],
            });
            void queryClient.invalidateQueries({
              queryKey: [WIDGET_SUMMARY_QUERY_KEY],
            });
          });
        });

        es.addEventListener(PRICES_CHANGED_EVENT, () => {
          void queryClient.invalidateQueries({ queryKey: businessKeys.root() });
          void queryClient.invalidateQueries({ queryKey: collectionCardsKeys.root() });
        });

        es.addEventListener(ORG_CARD_STATS_REFRESHED_EVENT, () => {
          void queryClient.invalidateQueries({ queryKey: [ORG_OVERVIEW_QUERY_KEY] });
          void queryClient.invalidateQueries({ queryKey: [WIDGET_SUMMARY_QUERY_KEY] });
        });

        es.addEventListener("status", (e) => {
          const next = JSON.parse((e as MessageEvent).data) as SyncState;
          setSyncState({
            ...next,
            logs:
              next.vectorizeOn === "browser"
                ? next.logs.filter((line) => !isBrowserSaveLog(line))
                : next.logs,
          });
        });
        es.addEventListener("progress", (e) => {
          const update = JSON.parse(
            (e as MessageEvent).data,
          ) as Partial<SyncState>;
          setSyncState((prev) => ({ ...prev, ...update }));
        });
        es.addEventListener("done", (e) => {
          const update = JSON.parse(
            (e as MessageEvent).data,
          ) as Partial<SyncState>;
          setSyncState((prev) => ({ ...prev, ...update }));
        });
        es.addEventListener("log", (e) => {
          const { line } = JSON.parse((e as MessageEvent).data) as {
            line: string;
          };
          setSyncState((prev) =>
            prev.vectorizeOn === "browser" && isBrowserSaveLog(line)
              ? prev
              : { ...prev, logs: [...prev.logs.slice(-199), line] },
          );
        });

        es.addEventListener(DEPLOY_STATUS_EVENT, (e) => {
          setDeployNotice(
            JSON.parse((e as MessageEvent).data) as DeployNotice | null,
          );
        });

        es.addEventListener("sync_error", (e) => {
          const { message } = JSON.parse((e as MessageEvent).data) as {
            message: string;
          };
          setSyncState((prev) => ({
            ...prev,
            status: "failed",
            logs: [...prev.logs.slice(-199), `Error: ${message}`],
          }));
        });

        setEventSource(es);
      })
      .catch((error) => {
        console.error("Opening the live stream failed, retrying", error);
        reconnectAfterDelay(false);
      });

    return () => {
      cancelled = true;
      if (setupRetryTimer) clearTimeout(setupRetryTimer);
      setStreamId(null);
      setEventSource((prev) => {
        prev?.close();
        return null;
      });
    };
  }, [orgId, queryClient, streamSetupAttempt]);

  useEffect(() => {
    if (!eventSource || eventSource.readyState === EventSource.CLOSED) return;
    if (guidsKey === guidsKeyOnStream.current) return;
    const reconnect = () => setStreamSetupAttempt((attempt) => attempt + 1);
    if (!streamId) {
      const readyTimer = setTimeout(reconnect, APP_STREAM_READY_WAIT_MS);
      return () => clearTimeout(readyTimer);
    }
    const guids = guidsKey ? guidsKey.split(",") : [];
    guidsKeyOnStream.current = guidsKey;
    recordSessionInits(eventSource, guids);
    let isReplaced = false;
    latestWatchRequest.current = latestWatchRequest.current
      .then(() => (isReplaced ? undefined : watchCollectionsOnAppStream(streamId, guids)))
      .catch(() => {
        if (!isReplaced) reconnect();
      });
    return () => {
      isReplaced = true;
    };
  }, [eventSource, guidsKey, streamId]);

  const streamSourceValue = useMemo<AppStreamSourceContextValue>(
    () => ({ eventSource, watchCollection }),
    [eventSource, watchCollection],
  );
  const collectionLocksValue = useMemo<CollectionLocksContextValue>(
    () => ({ locks, currentUserId }),
    [locks, currentUserId],
  );

  return (
    <AppStreamSourceContext value={streamSourceValue}>
      <CollectionLocksContext value={collectionLocksValue}>
        <LiveSessionCountsContext value={liveCounts}>
          <SessionViewersContext value={viewersByGuid}>
            <SyncStateContext value={syncState}>
              <DeployNoticeContext value={deployNotice}>
                {children}
              </DeployNoticeContext>
            </SyncStateContext>
          </SessionViewersContext>
        </LiveSessionCountsContext>
      </CollectionLocksContext>
    </AppStreamSourceContext>
  );
}

export function useCollectionLocks() {
  const { locks, currentUserId } = useContext(CollectionLocksContext);
  return {
    locks,
    currentUserId,
    isLockedByOther: (guid: string) => {
      const lock = locks[guid];
      return !!(lock && lock.userId !== currentUserId);
    },
  };
}

export function useLiveSessionCounts(): Record<string, number> {
  return useContext(LiveSessionCountsContext);
}

export function useSessionViewersByGuid(): Record<string, SessionViewer[]> {
  return useContext(SessionViewersContext);
}

export function useSyncState(): SyncState {
  return useContext(SyncStateContext);
}

export function useDeployNotice(): DeployNotice | null {
  return useContext(DeployNoticeContext);
}

export function useCollectionStream(
  guid: string | undefined,
): EventSource | null {
  const { eventSource, watchCollection } = useContext(AppStreamSourceContext);

  useEffect(() => {
    if (!guid) return;
    return watchCollection(guid);
  }, [guid, watchCollection]);

  return guid ? eventSource : null;
}

export function useAppStreamSource() {
  return useContext(AppStreamSourceContext).eventSource;
}
