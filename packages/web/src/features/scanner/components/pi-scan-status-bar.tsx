import { useOrg } from "@/features/companies/api/use-organization";
import { createPiScanPendingSaveObserver } from "@/features/scanner/lib/pi-scan-pending-save";
import {
  SCAN_GIFT_REVEAL_EVENT,
  type PiScanPendingSave,
  type ScanGiftReveal,
} from "@magic-vault/shared";
import { showScanGiftReveal } from "@/features/scanner/lib/scan-gift-reveal-store";
import { usePiHost } from "@/hooks/use-pi-host";
import { usePiScanSound } from "@/features/sounds/api/use-pi-scan-sound";
import { Button } from "@/components/ui/button";
import { useDevice } from "@/features/calibration/api/use-device";
import { useCollections } from "@/features/collections/api/use-collections";
import { invalidateCollectionCards } from "@/features/collections/lib/card-page-cache";
import {
  emergencyStopPiScanSession,
  pausePiScanSession,
  piScanHoldsPort,
  resumePiScanSession,
  stopPiScanSession,
} from "@/features/scanner/api/pi-scan-session";
import { useStations } from "@/features/scanner/api/use-stations";
import { PiCameraPreview } from "@/features/scanner/components/pi-camera-preview";
import { StationStatusDot } from "@/features/scanner/components/station-status-dot";
import { settlePiScanSessionRequest } from "@/features/scanner/lib/pi-scan-session-result";
import {
  getPiScanState,
  subscribePiScan,
  takePiScanAnnouncement,
} from "@/features/scanner/lib/pi-scan-store";
import { piScanStatusText } from "@/features/scanner/lib/pi-scan-status";
import { linkedPiScanHostGuid } from "@/features/scanner/lib/pi-scan-target";
import { useAppStreamSource, useCollectionStream } from "@/lib/app-stream";
import { PI_SCAN_CARD_EVENTS } from "@/lib/constants/scanner";
import { toast } from "@/lib/toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  IconHandStop,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerStop,
} from "@tabler/icons-react";
import { SecondAttemptActions } from "@/features/scanner/components/second-attempt-actions";
import { secondAttemptHoldText } from "@/features/scanner/lib/second-attempt";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

export function PiScanStatusBar() {
  const { t } = useTranslation("scanner");
  const device = useDevice();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const state = useSyncExternalStore(subscribePiScan, getPiScanState);
  const piHost = usePiHost();
  usePiScanSound(state, piHost);
  const { activeOrg } = useOrg();
  const appStream = useAppStreamSource();
  const pendingSaveObserver = useMemo(
    () =>
      createPiScanPendingSaveObserver(activeOrg?.id ?? null, (guid) => {
        void invalidateCollectionCards(queryClient, guid);
      }),
    [activeOrg?.id, queryClient],
  );
  useEffect(() => () => pendingSaveObserver.clear(), [pendingSaveObserver]);
  useEffect(() => {
    if (
      !piHost ||
      (!state.pendingSave &&
        state.phase !== "running" &&
        state.phase !== "paused")
    ) {
      pendingSaveObserver.clear();
      return;
    }
    if (state.pendingSave) pendingSaveObserver.apply(state.pendingSave);
  }, [pendingSaveObserver, piHost, state.pendingSave, state.phase]);
  useEffect(() => {
    if (!piHost || !appStream) return;
    const receive = (event: Event) => {
      try {
        pendingSaveObserver.apply(
          JSON.parse((event as MessageEvent).data) as PiScanPendingSave,
        );
      } catch {}
    };
    appStream.addEventListener("pi_scan_pending_save", receive);
    return () => appStream.removeEventListener("pi_scan_pending_save", receive);
  }, [pendingSaveObserver, piHost, appStream]);
  const hostSessionLive = piScanHoldsPort(state);
  useEffect(() => {
    if (!piHost || !appStream || !hostSessionLive) return;
    const receive = (event: Event) => {
      try {
        showScanGiftReveal(
          JSON.parse((event as MessageEvent).data) as ScanGiftReveal,
        );
      } catch {}
    };
    appStream.addEventListener(SCAN_GIFT_REVEAL_EVENT, receive);
    return () => appStream.removeEventListener(SCAN_GIFT_REVEAL_EVENT, receive);
  }, [piHost, appStream, hostSessionLive]);
  const { collections } = useCollections();
  const { stations, claimStationCollection } = useStations();
  const hostStationId = stations[0]?.id;
  const sessionLive = piScanHoldsPort(state);
  const watchGuid = sessionLive
    ? (state.collectionGuid ?? undefined)
    : undefined;
  const eventSource = useCollectionStream(watchGuid);
  const followed = useRef<string | null>(null);
  const onScanner = pathname === "/app" || pathname === "/app/";

  useEffect(() => {
    const kind = takePiScanAnnouncement(state);
    if (kind === "error") {
      toast.error(t("scannedCards.sorterError.title"), {
        description: state.message ?? "",
        duration: Infinity,
        dismissible: true,
      });
    } else if (kind === "info" && state.message) toast.info(state.message);
  }, [state, t]);

  useEffect(() => {
    if (!sessionLive || !state.collectionGuid || !hostStationId) {
      followed.current = null;
      return;
    }
    const followKey = `${hostStationId}:${state.collectionGuid}`;
    if (followed.current === followKey) return;
    if (claimStationCollection(hostStationId, state.collectionGuid)) {
      followed.current = followKey;
    }
  }, [
    sessionLive,
    state.collectionGuid,
    claimStationCollection,
    hostStationId,
  ]);

  useEffect(() => {
    if (!eventSource || !watchGuid) return;
    const guid = watchGuid;
    const refresh = () => {
      void invalidateCollectionCards(queryClient, guid);
    };
    const names = PI_SCAN_CARD_EVENTS.map((name) => `session:${guid}:${name}`);
    for (const name of names) eventSource.addEventListener(name, refresh);
    return () => {
      for (const name of names) eventSource.removeEventListener(name, refresh);
    };
  }, [eventSource, watchGuid, queryClient]);

  if (!sessionLive || linkedPiScanHostGuid()) return null;

  const collection = collections.find(
    (item) => item.guid === state.collectionGuid,
  );
  const status = piScanStatusText(t, state);
  const paused = state.phase === "paused";
  const secondAttemptHold = paused ? (state.secondAttemptHold ?? null) : null;

  const onPause = () => {
    void settlePiScanSessionRequest(
      paused ? resumePiScanSession() : pausePiScanSession(),
      t("piScan.requestFailed"),
    );
  };

  const resumeHeldCard = (secondAttempt: "tryAgain" | "sortAnyway") => {
    void settlePiScanSessionRequest(
      resumePiScanSession({ secondAttempt }),
      t("piScan.requestFailed"),
    );
  };

  const onStop = () => {
    void settlePiScanSessionRequest(
      stopPiScanSession(),
      t("piScan.requestFailed"),
    );
  };

  const onEmergencyStop = () => {
    void settlePiScanSessionRequest(
      emergencyStopPiScanSession(),
      t("piScan.requestFailed"),
    );
  };

  return (
    <div className="flex items-center gap-2 border-b bg-card px-3 py-1.5 text-xs">
      {!onScanner && (
        <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
          <PiCameraPreview
            cameraId={state.cameraId}
            alt={t("piScan.preview")}
            rotated
            flipped={device?.flipCamera}
            className="absolute max-w-none"
          />
        </div>
      )}
      <StationStatusDot status={paused ? "paused" : "sorting"} />
      <div className="min-w-0 flex-1">
        <p
          role="status"
          aria-live="polite"
          className="truncate font-medium text-foreground"
        >
          {collection ? `${collection.name} · ${status}` : status}
        </p>
        {secondAttemptHold && (
          <p className="truncate text-2xs text-foreground/70">
            {secondAttemptHoldText(t, secondAttemptHold)}
          </p>
        )}
        <p className="text-2xs text-foreground/70">
          {t("piScan.count", { count: state.cardsScanned })}
        </p>
      </div>
      {!onScanner && (
        <Button
          variant="ghost"
          nativeButton={false}
          render={<Link to="/app" />}
        >
          {t("piScan.openScanner")}
        </Button>
      )}
      {secondAttemptHold ? (
        <SecondAttemptActions
          disabled={state.stopping}
          onTryAgain={() => resumeHeldCard("tryAgain")}
          onSortAnyway={() => resumeHeldCard("sortAnyway")}
        />
      ) : (
        <Button variant="outline" onClick={onPause} disabled={state.stopping}>
          {paused ? <IconPlayerPlay /> : <IconPlayerPause />}
          {paused ? t("piScan.resume") : t("piScan.pause")}
        </Button>
      )}
      <Button variant="outline" onClick={onStop} disabled={state.stopping}>
        <IconPlayerStop />
        {t("piScan.stop")}
      </Button>
      <Button variant="destructive" onClick={onEmergencyStop}>
        <IconHandStop />
        {t("emergencyStop.stop")}
      </Button>
    </div>
  );
}
