import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import EventSource from "react-native-sse";
import {
  DEPLOY_STATUS_EVENT,
  MACHINES_INIT_EVENT,
  MACHINE_REMOVED_EVENT,
  MACHINE_STATUS_EVENT,
  removeMachineStatusFromList,
  sortMachinesForDisplay,
  upsertMachineStatus,
  type MachineStatus,
  ORDERS_CHANGED_EVENT,
  ORDER_PICK_PROGRESS_REFRESH_KEY,
  ORDER_PICK_PROGRESS_REFRESH_MS,
  type OrdersChangedEvent,
  PICK_LIST_CHANGED_EVENT,
  binSetsWithBinPickList,
  type BinSet,
  type PickListChangedEvent,
  TRADE_OFFERS_CHANGED_EVENT,
  CARD_RESERVATIONS_CHANGED_EVENT,
  MY_CARD_RESERVATIONS_CHANGED_EVENT,
  MY_TRADE_OFFERS_CHANGED_EVENT,
  ORG_CARD_STATS_REFRESHED_EVENT,
  PRICES_CHANGED_EVENT,
  SORTERS_CHANGED_EVENT,
  PI_HOST_STATUS_EVENT,
  applyPiHostStatusEvent,
  isUnknownPiHostStatusEvent,
  SCAN_SAVE_COLLECTIONS_REFRESH_MS,
  createKeyedRefreshThrottle,
  type CollectionsChangedEvent,
  type DeployNotice,
  type PiHostStatusEvent,
  BULK_JOB_PROGRESS_EVENT,
  bulkJobsWithEvent,
  hasScanPhotoZipDownload,
  isIntakeBulkJob,
  isPricingBulkJob,
  lotsWithBulkJobEvent,
  overviewWithBulkJobEvent,
  type BulkJob,
  type BulkJobProgressEvent,
  type BusinessOverview,
  type IntakeLot,
  type IntakeLotDetail,
} from "@magic-vault/shared";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import {
  BUSINESS_INTAKE_QUERY_KEY,
  BUSINESS_ORDERS_QUERY_KEY,
  BUSINESS_OVERVIEW_QUERY_KEY,
  BUSINESS_QUERY_KEY,
  BUSINESS_RESERVATIONS_QUERY_KEY,
} from "@/lib/constants/business";
import { OUTGOING_TRADE_OFFERS_QUERY_KEY, TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import { MY_CARD_RESERVATIONS_QUERY_KEY } from "@/lib/constants/card-reservations";
import { RASPBERRY_PIS_QUERY_KEY } from "@/lib/constants/raspberry-pis";
import { BUSINESS_FLEET_QUERY_KEY, SORTER_LINKS_QUERY_KEY } from "@/lib/constants/query";
import { BULK_JOB_NOTICES_QUERY_KEY, BULK_JOBS_QUERY_KEY } from "@/lib/constants/bulk-jobs";
import { WIDGET_SUMMARY_QUERY_KEY } from "@/lib/constants/widgets";
import { wasBulkJobStartedHere } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { refreshIntakeQueriesAfterCollectionsChange } from "@/features/business/lib/intake-live-refresh";
import type { RaspberryPiList } from "@/lib/interfaces/raspberry-pis";
import { getRequestAuth } from "@/lib/api/client";
import { useSession } from "@/lib/auth/session";
import { API_BASE } from "@/lib/constants/config";
import { publishCollectionsChanged } from "@/features/stream/lib/collections-changed-listeners";
import { createStreamReconnectPolicy } from "@/features/stream/lib/stream-reconnect";
import { SCAN_LOCK_TTL_MS, STREAM_BACKGROUND_RECONNECT_MS } from "@/lib/constants/stream";
import type { ScanLockInfo } from "@/lib/interfaces/stream";

const ScanLocksContext = createContext<Record<string, ScanLockInfo>>({});
const DeployNoticeContext = createContext<DeployNotice | null>(null);
const MachineStatusesContext = createContext<MachineStatus[]>([]);
const BulkJobNoticeContext = createContext<BulkJobProgressEvent | null>(null);

const throttleScanSaveCollectionsRefresh = createKeyedRefreshThrottle(SCAN_SAVE_COLLECTIONS_REFRESH_MS);
const throttleOrderPickProgressRefresh = createKeyedRefreshThrottle(ORDER_PICK_PROGRESS_REFRESH_MS);

function parse<T>(data: string | null | undefined): T | null {
  if (!data) return null;
  try {
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record };
  delete next[key];
  return next;
}

export function AppStreamProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { status, activeOrgId, user } = useSession();
  const userId = user?.id ?? null;
  const [locks, setLocks] = useState<Record<string, ScanLockInfo>>({});
  const [deployNotice, setDeployNotice] = useState<DeployNotice | null>(null);
  const [machines, setMachines] = useState<MachineStatus[]>([]);
  const [bulkJobNotice, setBulkJobNotice] = useState<BulkJobProgressEvent | null>(null);

  useEffect(() => {
    setLocks({});
    setDeployNotice(null);
    setMachines([]);
    if (status !== "signed-in" || !activeOrgId) return;
    let source: EventSource<string> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;
    let hasOpenedBefore = false;
    const reconnectPolicy = createStreamReconnectPolicy();
    let connectAttempt = 0;
    let backgroundedAt: number | null = null;

    const refreshSorters = () => {
      void queryClient.invalidateQueries({ queryKey: [SORTER_LINKS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_FLEET_QUERY_KEY });
    };

    const refreshAfterReconnect = () => {
      refreshSorters();
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_ORDERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_RESERVATIONS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: [OUTGOING_TRADE_OFFERS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: [MY_CARD_RESERVATIONS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: [RASPBERRY_PIS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: BULK_JOBS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BULK_JOB_NOTICES_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_INTAKE_QUERY_KEY });
    };

    const connect = async () => {
      const attempt = ++connectAttempt;
      const { token } = await getRequestAuth();
      if (cancelled || attempt !== connectAttempt) return;
      const params = new URLSearchParams({ orgId: activeOrgId });
      if (token) params.set("token", token);
      const es = new EventSource<string>(`${API_BASE}/api/stream?${params.toString()}`, { pollingInterval: 0 });
      source = es;
      const on = (name: string, handler: (data: string | null) => void) =>
        es.addEventListener(name, (event) => handler((event as { data: string | null }).data));

      es.addEventListener("open", () => {
        reconnectPolicy.opened();
        if (hasOpenedBefore) refreshAfterReconnect();
        hasOpenedBefore = true;
      });

      on("lock_init", (data) => setLocks(parse<{ locks: Record<string, ScanLockInfo> }>(data)?.locks ?? {}));
      on("lock_acquired", (data) => {
        const lock = parse<{ guid: string; userId: string; displayName: string }>(data);
        if (!lock) return;
        setLocks((prev) => ({
          ...prev,
          [lock.guid]: { userId: lock.userId, displayName: lock.displayName, expiresAt: Date.now() + SCAN_LOCK_TTL_MS },
        }));
      });
      on("lock_released", (data) => {
        const lock = parse<{ guid: string }>(data);
        if (lock) setLocks((prev) => without(prev, lock.guid));
      });
      on("collections_changed", (data) => {
        const refreshCollections = () => void queryClient.invalidateQueries({ queryKey: ["collections"] });
        const changed = parse<CollectionsChangedEvent>(data);
        if (changed?.onlyScanSaves) {
          throttleScanSaveCollectionsRefresh(activeOrgId, refreshCollections);
        } else {
          refreshCollections();
        }
        refreshIntakeQueriesAfterCollectionsChange(queryClient, changed);
        publishCollectionsChanged(changed);
      });
      on(PRICES_CHANGED_EVENT, () => {
        void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: ["collection-cards"] });
      });
      on(ORG_CARD_STATS_REFRESHED_EVENT, () => {
        void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
        void queryClient.invalidateQueries({ queryKey: [WIDGET_SUMMARY_QUERY_KEY] });
      });
      on(ORDERS_CHANGED_EVENT, (data) => {
        const refreshOrders = () => void queryClient.invalidateQueries({ queryKey: BUSINESS_ORDERS_QUERY_KEY });
        if (parse<OrdersChangedEvent>(data)?.onlyPickProgress) {
          throttleOrderPickProgressRefresh(ORDER_PICK_PROGRESS_REFRESH_KEY, refreshOrders);
          return;
        }
        refreshOrders();
      });
      on(BULK_JOB_PROGRESS_EVENT, (data) => {
        const event = parse<BulkJobProgressEvent>(data);
        if (!event) return;
        const { job, outcome } = event;
        queryClient.setQueryData<BulkJob[]>(BULK_JOBS_QUERY_KEY, (current) => bulkJobsWithEvent(current ?? [], event));
        if (isIntakeBulkJob(job)) {
          queryClient.setQueriesData<BusinessOverview>({ queryKey: BUSINESS_OVERVIEW_QUERY_KEY }, (current) =>
            current ? overviewWithBulkJobEvent(current, event) : current,
          );
          queryClient.setQueriesData<IntakeLot[]>({ queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "open"] }, (current) =>
            current ? lotsWithBulkJobEvent(current, event) : current,
          );
          queryClient.setQueryData<IntakeLotDetail>([...BUSINESS_INTAKE_QUERY_KEY, "lot", job.subjectGuid], (current) =>
            current ? lotsWithBulkJobEvent([current], event)[0] : current,
          );
        }
        if (outcome === "finished") {
          void queryClient.invalidateQueries({ queryKey: BULK_JOB_NOTICES_QUERY_KEY });
          if (!hasScanPhotoZipDownload(job)) {
            void queryClient.invalidateQueries({ queryKey: ["collection-cards"] });
            void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
          }
          if (isIntakeBulkJob(job) || isPricingBulkJob(job)) {
            void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
          }
        }
        const isStartedByUser = userId !== null && job.startedByUserId === userId;
        if (outcome !== "progress" && (isStartedByUser || wasBulkJobStartedHere(job.guid))) setBulkJobNotice(event);
      });
      on(PICK_LIST_CHANGED_EVENT, (data) => {
        const changed = parse<PickListChangedEvent>(data);
        if (!changed?.binGuid) return;
        queryClient.setQueryData<BinSet[]>(binSetsQueryOptions(activeOrgId).queryKey, (old) =>
          binSetsWithBinPickList(old, changed.binGuid, changed.pickList),
        );
      });
      on(TRADE_OFFERS_CHANGED_EVENT, () => void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] }));
      on(
        CARD_RESERVATIONS_CHANGED_EVENT,
        () => {
          void queryClient.invalidateQueries({ queryKey: BUSINESS_RESERVATIONS_QUERY_KEY });
          void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
        },
      );
      on(
        MY_TRADE_OFFERS_CHANGED_EVENT,
        () => void queryClient.invalidateQueries({ queryKey: [OUTGOING_TRADE_OFFERS_QUERY_KEY] }),
      );
      on(
        MY_CARD_RESERVATIONS_CHANGED_EVENT,
        () => void queryClient.invalidateQueries({ queryKey: [MY_CARD_RESERVATIONS_QUERY_KEY] }),
      );
      on(SORTERS_CHANGED_EVENT, refreshSorters);
      on(DEPLOY_STATUS_EVENT, (data) => setDeployNotice(parse<DeployNotice | null>(data)));
      on(PI_HOST_STATUS_EVENT, (data) => {
        const event = parse<PiHostStatusEvent>(data);
        if (!event) return;
        const queryKey = [RASPBERRY_PIS_QUERY_KEY, activeOrgId];
        const current = queryClient.getQueryData<RaspberryPiList>(queryKey);
        if (current && isUnknownPiHostStatusEvent(current.hosts, event)) {
          void queryClient.invalidateQueries({ queryKey });
          return;
        }
        queryClient.setQueryData<RaspberryPiList>(queryKey, (current) =>
          current ? { ...current, hosts: applyPiHostStatusEvent(current.hosts, event) } : current,
        );
      });
      on(MACHINES_INIT_EVENT, (data) =>
        setMachines(sortMachinesForDisplay(parse<{ machines: MachineStatus[] }>(data)?.machines ?? [])),
      );
      on(MACHINE_STATUS_EVENT, (data) => {
        const status = parse<MachineStatus>(data);
        if (status) setMachines((prev) => upsertMachineStatus(prev, status));
      });
      on(MACHINE_REMOVED_EVENT, (data) => {
        const removed = parse<{ machineId: string }>(data);
        if (removed) setMachines((prev) => removeMachineStatusFromList(prev, removed.machineId));
      });
      es.addEventListener("error", (event) => {
        if (source !== es) return;
        es.close();
        if (cancelled) return;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => void connect(), reconnectPolicy.delayAfterError(event));
      });
    };

    const closeSource = () => {
      const current = source;
      source = null;
      current?.removeAllEventListeners();
      current?.close();
    };

    const appStateSubscription = AppState.addEventListener("change", (appState) => {
      if (appState !== "active") {
        backgroundedAt ??= Date.now();
        return;
      }
      const wasBackgroundedAt = backgroundedAt;
      backgroundedAt = null;
      if (wasBackgroundedAt === null || Date.now() - wasBackgroundedAt < STREAM_BACKGROUND_RECONNECT_MS) return;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = null;
      closeSource();
      void connect();
    });

    void connect();
    return () => {
      cancelled = true;
      appStateSubscription.remove();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      closeSource();
    };
  }, [status, activeOrgId, queryClient, userId]);

  return (
    <ScanLocksContext.Provider value={locks}>
      <DeployNoticeContext.Provider value={deployNotice}>
        <MachineStatusesContext.Provider value={machines}>
          <BulkJobNoticeContext.Provider value={bulkJobNotice}>{children}</BulkJobNoticeContext.Provider>
        </MachineStatusesContext.Provider>
      </DeployNoticeContext.Provider>
    </ScanLocksContext.Provider>
  );
}

export function useScanLocks(): Record<string, ScanLockInfo> {
  return useContext(ScanLocksContext);
}

export function useDeployNotice(): DeployNotice | null {
  return useContext(DeployNoticeContext);
}

export function useMachineStatuses(): MachineStatus[] {
  return useContext(MachineStatusesContext);
}

export function useBulkJobNotice(): BulkJobProgressEvent | null {
  return useContext(BulkJobNoticeContext);
}
