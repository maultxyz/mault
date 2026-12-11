import { usePiHostState } from "@/hooks/use-pi-host";
import { billingQueryOptions } from "@/features/billing/api/billing";
import { useOrg } from "@/features/companies/api/use-organization";
import { useDesktopRunsVisionModels } from "@/features/scanner/lib/desktop-vision";
import { useEffectiveExecutionProvider } from "@/features/scanner/lib/onnx-runtime";
import {
  CPU_INFERENCE_MAX_CONNECTED_SORTERS,
  PARKED_PANELS_ROOT_CLASS,
} from "@/lib/constants/scanner";
import {
  ACTIVE_COLLECTION_STORAGE_KEY,
  DEVICE_PREFS_STORAGE_KEY_PREFIX,
} from "@/lib/constants/storage-keys";
import type {
  DevicePrefs,
  SorterLimitReason,
  StationAttention,
  StationConnectKind,
  StationConnector,
  StationContextValue,
  StationPanelLayout,
  StationState,
  StationsContextValue,
} from "@/lib/interfaces/stations";
import { MAX_CONNECTED_SORTERS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const StationsContext = createContext<StationsContextValue | null>(null);
export const StationContext = createContext<StationContextValue | null>(null);

function newStation(collectionGuid: string | null = null): StationState {
  return {
    id: crypto.randomUUID(),
    deviceGuid: null,
    collectionGuid,
    cameraId: null,
  };
}

function initialStation(): StationState {
  return newStation(localStorage.getItem(ACTIVE_COLLECTION_STORAGE_KEY));
}

function loadDevicePrefs(orgId: string): Record<string, DevicePrefs> {
  try {
    const raw = localStorage.getItem(DEVICE_PREFS_STORAGE_KEY_PREFIX + orgId);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") return parsed;
  } catch {}
  return {};
}

export function StationsProvider({ children }: { children: React.ReactNode }) {
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const { piHost, piSorter } = usePiHostState();
  const executionProvider = useEffectiveExecutionProvider();
  const desktopRunsVisionModels = useDesktopRunsVisionModels();
  const planSorterLimit = Math.min(
    billing?.maxConnectedSorters ?? MAX_CONNECTED_SORTERS,
    MAX_CONNECTED_SORTERS,
  );
  const inferenceSorterLimit =
    executionProvider === "wasm" && !piHost && !desktopRunsVisionModels
      ? CPU_INFERENCE_MAX_CONNECTED_SORTERS
      : MAX_CONNECTED_SORTERS;
  const maxConnectedSorters = piSorter ? 1 : Math.min(planSorterLimit, inferenceSorterLimit);
  const sorterLimitReason: SorterLimitReason =
    inferenceSorterLimit < planSorterLimit
      ? "cpuInference"
      : planSorterLimit >= MAX_CONNECTED_SORTERS
        ? "hardCap"
        : "plan";
  const maxConnectedSortersRef = useRef(maxConnectedSorters);
  maxConnectedSortersRef.current = piSorter ? 0 : maxConnectedSorters;
  const [stations, setStationsState] = useState<StationState[]>(() => [
    initialStation(),
  ]);
  const [activeStationId, setActiveStationIdState] = useState(
    () => stations[0].id,
  );
  const [connectedStationIds, setConnectedStationIdsState] = useState<
    ReadonlySet<string>
  >(() => new Set());
  const [panelLayout, setPanelLayout] = useState<StationPanelLayout | null>(
    null,
  );
  const [stationAttention, setStationAttention] = useState<
    ReadonlyMap<string, StationAttention>
  >(() => new Map());
  const reportStationAttention = useCallback(
    (id: string, attention: StationAttention | null) => {
      setStationAttention((previous) => {
        if ((previous.get(id) ?? null) === attention) return previous;
        const next = new Map(previous);
        if (attention) next.set(id, attention);
        else next.delete(id);
        return next;
      });
    },
    [],
  );
  const stationsRef = useRef(stations);
  const activeStationIdRef = useRef(activeStationId);
  const connectedRef = useRef(connectedStationIds);
  const devicePrefsRef = useRef<Record<string, DevicePrefs>>({});
  const connectorsRef = useRef(new Map<string, StationConnector>());
  const hardwareClaimsRef = useRef(new Map<string, string>());
  const panelElementsRef = useRef(new Map<string, HTMLElement>());
  const overviewTileElementsRef = useRef(new Map<string, HTMLElement>());
  const parkedSlotsRef = useRef(new Map<string, HTMLElement>());
  const parkingRootRef = useRef<HTMLElement | null>(null);
  const [panelsDocked, setPanelsDocked] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);

  const setStations = useCallback((next: StationState[]) => {
    for (const id of panelElementsRef.current.keys()) {
      if (!next.some((s) => s.id === id)) panelElementsRef.current.delete(id);
    }
    for (const id of overviewTileElementsRef.current.keys()) {
      if (!next.some((s) => s.id === id)) {
        overviewTileElementsRef.current.delete(id);
      }
    }
    for (const [id, slot] of parkedSlotsRef.current) {
      if (next.some((s) => s.id === id)) continue;
      slot.remove();
      parkedSlotsRef.current.delete(id);
    }
    stationsRef.current = next;
    setStationsState(next);
  }, []);

  const setActive = useCallback((id: string) => {
    activeStationIdRef.current = id;
    setActiveStationIdState(id);
  }, []);

  const setConnected = useCallback((next: ReadonlySet<string>) => {
    connectedRef.current = next;
    setConnectedStationIdsState(next);
  }, []);

  const isLive = useCallback(
    (id: string) =>
      connectedRef.current.has(id) || activeStationIdRef.current === id,
    [],
  );

  const loadedOrgIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!orgId) return;
    devicePrefsRef.current = loadDevicePrefs(orgId);
    const previousOrgId = loadedOrgIdRef.current;
    loadedOrgIdRef.current = orgId;
    if (previousOrgId === null || previousOrgId === orgId) return;
    const fresh = initialStation();
    setConnected(new Set());
    setStations([fresh]);
    setActive(fresh.id);
  }, [orgId, setStations, setActive, setConnected]);

  useEffect(() => {
    if (!orgId) return;
    let changed = false;
    const prefs = { ...devicePrefsRef.current };
    for (const s of stations) {
      if (!s.deviceGuid) continue;
      const existing = prefs[s.deviceGuid];
      if (
        existing?.collectionGuid !== s.collectionGuid ||
        existing?.cameraId !== s.cameraId
      ) {
        prefs[s.deviceGuid] = {
          collectionGuid: s.collectionGuid,
          cameraId: s.cameraId,
        };
        changed = true;
      }
    }
    if (changed) {
      devicePrefsRef.current = prefs;
      localStorage.setItem(
        DEVICE_PREFS_STORAGE_KEY_PREFIX + orgId,
        JSON.stringify(prefs),
      );
    }
    const active = stations.find((s) => s.id === activeStationId);
    if (active?.collectionGuid) {
      localStorage.setItem(
        ACTIVE_COLLECTION_STORAGE_KEY,
        active.collectionGuid,
      );
    }
  }, [orgId, stations, activeStationId]);

  const collectionTakenByOther = useCallback(
    (id: string, collectionGuid: string) =>
      stationsRef.current.some(
        (s) =>
          s.id !== id && s.collectionGuid === collectionGuid && isLive(s.id),
      ),
    [isLive],
  );

  const cameraTakenByOther = useCallback(
    (id: string, cameraId: string) =>
      stationsRef.current.some(
        (s) => s.id !== id && s.cameraId === cameraId && isLive(s.id),
      ),
    [isLive],
  );

  const updateStation = useCallback(
    (id: string, patch: Partial<StationState>) => {
      setStations(
        stationsRef.current.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      );
    },
    [setStations],
  );

  const setActiveStation = useCallback(
    (id: string) => {
      if (stationsRef.current.some((s) => s.id === id)) setActive(id);
    },
    [setActive],
  );

  const bindStationDevice = useCallback(
    (id: string, deviceGuid: string) => {
      const prefs = devicePrefsRef.current[deviceGuid];
      const restoredCollection =
        prefs?.collectionGuid &&
        !collectionTakenByOther(id, prefs.collectionGuid)
          ? prefs.collectionGuid
          : undefined;
      const restoredCamera =
        prefs?.cameraId && !cameraTakenByOther(id, prefs.cameraId)
          ? prefs.cameraId
          : undefined;
      setStations(
        stationsRef.current.map((s) =>
          s.id === id
            ? {
                ...s,
                deviceGuid,
                ...(restoredCollection
                  ? { collectionGuid: restoredCollection }
                  : {}),
                ...(restoredCamera ? { cameraId: restoredCamera } : {}),
              }
            : s.deviceGuid === deviceGuid
              ? { ...s, deviceGuid: null }
              : s,
        ),
      );
    },
    [collectionTakenByOther, cameraTakenByOther, setStations],
  );

  const claimStationCollection = useCallback(
    (id: string, collectionGuid: string | null) => {
      if (collectionGuid && collectionTakenByOther(id, collectionGuid)) {
        return false;
      }
      updateStation(id, { collectionGuid });
      return true;
    },
    [collectionTakenByOther, updateStation],
  );

  const setStationCamera = useCallback(
    (id: string, cameraId: string | null) => {
      const current = stationsRef.current.find((s) => s.id === id);
      if (current && current.cameraId !== cameraId) {
        updateStation(id, { cameraId });
      }
    },
    [updateStation],
  );

  const setStationConnected = useCallback(
    (id: string, connected: boolean) => {
      if (connectedRef.current.has(id) === connected) return;
      const next = new Set(connectedRef.current);
      if (connected) next.add(id);
      else next.delete(id);
      setConnected(next);
      if (!stationsRef.current.some((s) => s.id === id)) return;

      if (connected) {
        setActive(id);
        const self = stationsRef.current.find((s) => s.id === id);
        if (
          self?.collectionGuid &&
          collectionTakenByOther(id, self.collectionGuid)
        ) {
          updateStation(id, { collectionGuid: null });
        }
        const hasStandby = stationsRef.current.some(
          (s) => s.id !== id && !next.has(s.id),
        );
        if (!hasStandby) setStations([...stationsRef.current, newStation()]);
        return;
      }

      const remaining = stationsRef.current.filter(
        (s) => s.id === id || next.has(s.id),
      );
      setStations(remaining);
      if (activeStationIdRef.current === id) {
        const otherConnected = remaining.find((s) => next.has(s.id));
        if (otherConnected) setActive(otherConnected.id);
      } else if (!remaining.some((s) => s.id === activeStationIdRef.current)) {
        setActive(id);
      }
    },
    [
      collectionTakenByOther,
      setActive,
      setConnected,
      setStations,
      updateStation,
    ],
  );

  const registerConnector = useCallback(
    (id: string, connector: StationConnector) => {
      connectorsRef.current.set(id, connector);
      return () => {
        if (connectorsRef.current.get(id) === connector) {
          connectorsRef.current.delete(id);
        }
      };
    },
    [],
  );

  const connectAnotherSorter = useCallback((
    kind: StationConnectKind,
    bluetoothDevice?: BluetoothDevice,
    recentDeviceGuid?: string,
  ) => {
    if (connectedRef.current.size >= maxConnectedSortersRef.current) return;
    const standby = stationsRef.current.find(
      (s) => !connectedRef.current.has(s.id),
    );
    const connector = standby && connectorsRef.current.get(standby.id);
    if (!connector) return;
    void (kind.startsWith("pi:") ? connector.connect(kind.slice(3)) : kind === "usb" ? connector.connect(undefined, recentDeviceGuid) : connector.connectBluetooth(bluetoothDevice));
  }, []);

  const connectAnotherSorterCloud = useCallback((deviceGuid: string) => {
    if (connectedRef.current.size >= maxConnectedSortersRef.current) return;
    const standby = stationsRef.current.find(
      (s) => !connectedRef.current.has(s.id),
    );
    const connector = standby && connectorsRef.current.get(standby.id);
    if (!connector) return;
    void connector.connectCloud(deviceGuid);
  }, []);

  const connectPortToStandby = useCallback(async (port: SerialPort) => {
    if (connectedRef.current.size >= maxConnectedSortersRef.current) return;
    const standby = stationsRef.current.find(
      (s) => !connectedRef.current.has(s.id),
    );
    const connector = standby && connectorsRef.current.get(standby.id);
    if (!connector) return;
    await connector.connectPort(port);
  }, []);

  const connectBluetoothDeviceToStandby = useCallback(
    async (device: BluetoothDevice) => {
      if (connectedRef.current.size >= maxConnectedSortersRef.current) return;
      const standby = stationsRef.current.find(
        (s) => !connectedRef.current.has(s.id),
      );
      const connector = standby && connectorsRef.current.get(standby.id);
      if (!connector) return;
      await connector.connectBluetoothDevice(device);
    },
    [],
  );

  const isDeviceConnected = useCallback(
    (deviceGuid: string) =>
      stationsRef.current.some(
        (s) => s.deviceGuid === deviceGuid && connectedRef.current.has(s.id),
      ),
    [],
  );

  const releaseHardware = useCallback((id: string) => {
    for (const [hardwareId, holder] of hardwareClaimsRef.current) {
      if (holder === id) hardwareClaimsRef.current.delete(hardwareId);
    }
  }, []);

  const claimHardware = useCallback(
    (id: string, hardwareId: string) => {
      const holder = hardwareClaimsRef.current.get(hardwareId);
      if (
        holder &&
        holder !== id &&
        stationsRef.current.some((s) => s.id === holder)
      ) {
        return false;
      }
      releaseHardware(id);
      hardwareClaimsRef.current.set(hardwareId, id);
      return true;
    },
    [releaseHardware],
  );

  const disconnectStation = useCallback((id: string) => {
    connectorsRef.current.get(id)?.disconnect();
  }, []);

  const getPanelElement = useCallback((id: string) => {
    let el = panelElementsRef.current.get(id);
    if (!el) {
      el = document.createElement("div");
      el.style.display = "contents";
      panelElementsRef.current.set(id, el);
    }
    return el;
  }, []);

  const getOverviewTileElement = useCallback((id: string) => {
    let el = overviewTileElementsRef.current.get(id);
    if (!el) {
      el = document.createElement("div");
      el.style.display = "contents";
      overviewTileElementsRef.current.set(id, el);
    }
    return el;
  }, []);

  const getDevicePrefs = useCallback(
    (deviceGuid: string) => devicePrefsRef.current[deviceGuid],
    [],
  );

  const attachOverview = useCallback(() => {
    setOverviewOpen(true);
    return () => setOverviewOpen(false);
  }, []);

  const getParkingRoot = useCallback(() => {
    let root = parkingRootRef.current;
    if (!root) {
      root = document.createElement("div");
      root.className = PARKED_PANELS_ROOT_CLASS;
      root.inert = true;
      root.setAttribute("aria-hidden", "true");
      parkingRootRef.current = root;
    }
    if (!root.isConnected) document.body.appendChild(root);
    return root;
  }, []);

  useEffect(() => () => parkingRootRef.current?.remove(), []);

  const parkPanels = useCallback(() => {
    const root = getParkingRoot();
    for (const [id, el] of panelElementsRef.current) {
      const slot = el.parentElement;
      if (!slot || root.contains(slot)) continue;
      const { width, height } = slot.getBoundingClientRect();
      let parked = parkedSlotsRef.current.get(id);
      if (!parked) {
        parked = document.createElement("div");
        parkedSlotsRef.current.set(id, parked);
      }
      parked.className = slot.className;
      parked.style.width = `${width}px`;
      parked.style.height = `${height}px`;
      root.appendChild(parked);
      parked.appendChild(el);
    }
  }, [getParkingRoot]);

  const attachPanels = useCallback(
    (layout: StationPanelLayout) => {
      setPanelLayout(layout);
      setPanelsDocked(true);
      return () => {
        parkPanels();
        setPanelsDocked(false);
      };
    },
    [parkPanels],
  );

  const stationIdsNeedingAttention = useMemo(
    () =>
      stations
        .filter(
          (station) =>
            connectedStationIds.has(station.id) &&
            stationAttention.has(station.id),
        )
        .map((station) => station.id),
    [stations, connectedStationIds, stationAttention],
  );
  const nextStationIdNeedingAttention = useMemo(() => {
    const others = stationIdsNeedingAttention.filter(
      (id) => id !== activeStationId,
    );
    if (others.length === 0) return null;
    const order = stations.map((station) => station.id);
    const activePosition = order.indexOf(activeStationId);
    return (
      others.find((id) => order.indexOf(id) > activePosition) ?? others[0]
    );
  }, [stationIdsNeedingAttention, activeStationId, stations]);

  const value = useMemo<StationsContextValue>(
    () => ({
      stations,
      activeStationId,
      connectedStationIds,
      panelLayout,
      panelsDocked,
      maxConnectedSorters,
      sorterLimitReason,
      canConnectAnotherSorter: !piSorter && connectedStationIds.size < maxConnectedSorters,
      stationAttention,
      stationIdsNeedingAttention,
      nextStationIdNeedingAttention,
      reportStationAttention,
      isStationLive: (id) =>
        connectedStationIds.has(id) || activeStationId === id,
      setActiveStation,
      bindStationDevice,
      claimStationCollection,
      setStationCamera,
      setStationConnected,
      registerConnector,
      connectAnotherSorter,
      connectAnotherSorterCloud,
      connectPortToStandby,
      connectBluetoothDeviceToStandby,
      isDeviceConnected,
      claimHardware,
      releaseHardware,
      disconnectStation,
      getPanelElement,
      attachPanels,
      overviewOpen,
      attachOverview,
      getDevicePrefs,
      getOverviewTileElement,
    }),
    [
      stations,
      activeStationId,
      connectedStationIds,
      panelLayout,
      panelsDocked,
      maxConnectedSorters,
      piSorter,
      sorterLimitReason,
      stationAttention,
      stationIdsNeedingAttention,
      nextStationIdNeedingAttention,
      reportStationAttention,
      setActiveStation,
      bindStationDevice,
      claimStationCollection,
      setStationCamera,
      setStationConnected,
      registerConnector,
      connectAnotherSorter,
      connectAnotherSorterCloud,
      connectPortToStandby,
      connectBluetoothDeviceToStandby,
      isDeviceConnected,
      claimHardware,
      releaseHardware,
      disconnectStation,
      getPanelElement,
      attachPanels,
      overviewOpen,
      attachOverview,
      getDevicePrefs,
      getOverviewTileElement,
    ],
  );

  return <StationsContext value={value}>{children}</StationsContext>;
}

export function useStations() {
  const context = useContext(StationsContext);
  if (!context) {
    throw new Error("useStations must be used within a StationsProvider");
  }
  return context;
}

export function useStation() {
  const context = useContext(StationContext);
  if (!context) {
    throw new Error("useStation must be used within a StationScope");
  }
  return context;
}
