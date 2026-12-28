import { phoneCameraPath } from "@/lib/constants/collections";
import { useOptionalActiveCollection } from "@/features/collections/api/use-collections";
import {
  usePhoneCameraCapture,
} from "@/features/scanner/api/use-phone-camera-capture";
import { useStation, useStations } from "@/features/scanner/api/use-stations";
import {
  loadSavedFocus,
  saveFocus,
} from "@/features/scanner/lib/camera-focus";
import {
  applyPiImageControl,
  applyTrackImageControl,
  loadSavedImageControls,
  saveImageControl,
  trackImageControlRanges,
} from "@/features/scanner/lib/camera-image-controls";
import {
  applyZoom,
  currentZoomLevel,
  loadSavedZoom,
  saveZoom,
} from "@/features/scanner/lib/camera-zoom";
import {
  acquireLinkedPiCameraStream,
  acquirePiRelayStream,
  applyTrackFocus,
  applyPiFocus,
  applyPiZoom,
  browserMustUsePiCamera,
  focusRangeForTrack,
  isPiRelayTrack,
  listPiCameras,
  isPiCameraId,
  readPiCameraHealth,
  zoomRangeForTrack,
} from "@/features/scanner/lib/pi-camera";
import {
  CAMERA_IMAGE_CONTROLS_WITHOUT_RANGES,
  CAMERA_IMAGE_CONTROL_KEYS,
  DOCUMENT_SCANNER_CONTINUOUS_FEED_FLAG,
  DOCUMENT_SCANNER_FAST_DPI,
  DOCUMENT_SCANNER_SPEEDUPS_FLAG,
  DOCUMENT_SCANNERS_QUERY_KEY,
  FEEDER_CARD_DEFAULT_SETUP,
  FEEDER_SCAN_LANE_INITIAL_STATE,
  FLATBED_DEFAULT_PLACEMENT,
  PI_CAMERA_DEVICE_ID,
  SCANNER_HELPER_DPI,
} from "@/lib/constants/scanner";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { feederCardSpan, nextFeederScanLane } from "@/features/scanner/lib/feeder-scan-lane";
import { releaseDocumentScannerPages } from "@/features/scanner/lib/scan-page-source";
import {
  documentScannerKey,
  documentScannerModeOf,
  documentScannerOptionsFor,
  getDocumentScannerSessionBridge,
  isDocumentScannerCameraId,
  requireDocumentScannerSessionBridge,
} from "@/features/scanner/lib/document-scan-bridge";
import { logScannedPageSize } from "@/features/scanner/lib/scan-page-card-image";
import {
  decodeRotatedScanPage,
  feederCardRotationDegrees,
  otherSideMirrorAxis,
  hasStoredFeederCardSetup,
  loadFeederCardSetup,
  rotateScanPage,
  storeFeederCardSetup,
} from "@/features/scanner/lib/feeder-card-setup";
import {
  cropFlatbedPage,
  flatbedScanHeightMm,
  loadFlatbedPlacement,
  storeFlatbedPlacement,
} from "@/features/scanner/lib/flatbed-placement";
import { generateScanId } from "@/lib/utils";
import {
  piHostSupports,
  type CardContour,
  type DesktopDocumentScannerCaptureRequest,
  type DesktopDocumentScannerFeedResult,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  acquireFreeStream,
  applyCameraResolution,
  cameraResolutionFor,
  camerasHeldByOtherStations,
  stopMediaStream,
  waitForTrackSetup,
} from "@/features/scanner/lib/camera-stream";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePiHost } from "@/hooks/use-pi-host";
import { usePiScanMode } from "@/features/scanner/api/use-pi-scan-mode";
import { loadPiHost } from "@/lib/pi-host";
import type {
  CameraContextValue,
  CameraImageControlChange,
  CameraImageControlKey,
  CameraImageControlRequestQueue,
  CameraImageControlRanges,
  CameraImageControlValues,
  CameraRange,
  CameraSource,
  CameraStatus,
  DocumentScannerOption,
  DocumentScannerPages,
  DocumentScannerSessionState,
  FeederCardRotationDegrees,
  FeederCapture,
  FeederCardSetup,
  FeederScanLaneState,
  FeederCardSetupTestScan,
  FlatbedPlacement,
  PendingFocusDistance,
} from "@/lib/interfaces/scanner";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

const CameraContext = createContext<CameraContextValue | null>(null);
const cameraPreviewClaims = new Map<string, string>();

export function CameraProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation("scanner");
  const isMobile = useIsMobile();
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const cameraResolution = cameraResolutionFor(
    !isMobile && orgSettings?.saveFullResolutionScanPhotos === true,
  );
  const cameraResolutionRef = useRef(cameraResolution);
  cameraResolutionRef.current = cameraResolution;
  const piRemote = usePiHost();
  const { linkedPi } = usePiScanMode();
  const usesLinkedPiCamera = !!linkedPi;
  const linkedPiCalibrationGuid =
    linkedPi && linkedPi.connected && piHostSupports(linkedPi, "cameraHelper") ? linkedPi.guid : null;
  const linkedCalibrationClaimsRef = useRef(0);
  const [linkedCalibrationRequested, setLinkedCalibrationRequested] = useState(false);
  const [linkedCameraRestart, setLinkedCameraRestart] = useState(0);
  const claimLinkedPiCalibrationCamera = useCallback(() => {
    linkedCalibrationClaimsRef.current += 1;
    if (linkedCalibrationClaimsRef.current === 1) setLinkedCalibrationRequested(true);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      linkedCalibrationClaimsRef.current -= 1;
      if (linkedCalibrationClaimsRef.current === 0) setLinkedCalibrationRequested(false);
    };
  }, []);
  const linkedPiCameraGuid = linkedCalibrationRequested ? linkedPiCalibrationGuid : null;
  const linkedPreviewCameraIdRef = useRef<string | null>(null);
  const linkedPiCameraGuidRef = useRef(linkedPiCameraGuid);
  linkedPiCameraGuidRef.current = linkedPiCameraGuid;
  const pendingFocusDistanceRef = useRef<PendingFocusDistance | null>(null);
  const focusDistanceQueueRef = useRef(Promise.resolve());
  const [stream, setStream] = useState<MediaStream | null>(null);
  const relayClaimsRef = useRef(0);
  const [relayRequested, setRelayRequested] = useState(false);
  const claimPiCameraStream = useCallback(() => {
    relayClaimsRef.current += 1;
    if (relayClaimsRef.current === 1) setRelayRequested(true);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      relayClaimsRef.current -= 1;
      if (relayClaimsRef.current === 0) setRelayRequested(false);
    };
  }, []);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [focusRange, setFocusRange] = useState<CameraRange | null>(null);
  const [focusDistance, setFocusDistanceState] = useState<number | null>(
    null,
  );
  const [zoomRange, setZoomRange] = useState<CameraRange | null>(null);
  const [zoomLevel, setZoomLevelState] = useState<number | null>(null);
  const [imageControlRanges, setImageControlRanges] =
    useState<CameraImageControlRanges>(CAMERA_IMAGE_CONTROLS_WITHOUT_RANGES);
  const [imageControlValues, setImageControlValues] =
    useState<CameraImageControlValues>(CAMERA_IMAGE_CONTROLS_WITHOUT_RANGES);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const selectedCameraIdRef = useRef(selectedCameraId);
  selectedCameraIdRef.current = selectedCameraId;

  const enumerateWebcams = useCallback(async () => {
    const mediaDevices = navigator.mediaDevices;
    if (browserMustUsePiCamera() || !mediaDevices?.enumerateDevices) return;
    const devices = await mediaDevices.enumerateDevices();
    const webcams = devices.filter(
      (device) => device.kind === "videoinput" && device.deviceId,
    );
    setCameras((previous) =>
      previous.some((camera) => isPiCameraId(camera.deviceId))
        ? previous
        : webcams,
    );
  }, []);

  useEffect(() => {
    const mediaDevices = navigator.mediaDevices;
    if (browserMustUsePiCamera() || !mediaDevices?.enumerateDevices) return;
    const refreshWebcams = () => void enumerateWebcams().catch(() => {});
    refreshWebcams();
    mediaDevices.addEventListener("devicechange", refreshWebcams);
    return () => mediaDevices.removeEventListener("devicechange", refreshWebcams);
  }, [enumerateWebcams]);
  const [cameraSource, setCameraSource] = useState<CameraSource>("local");
  const streamRef = useRef<MediaStream | null>(null);
  const cameraStartAttemptRef = useRef(0);
  const previewingCameraRef = useRef(false);
  const queryClient = useQueryClient();
  const documentScannerBridge = useMemo(getDocumentScannerSessionBridge, []);
  const documentScannerSessionRef = useRef<DocumentScannerSessionState | null>(
    null,
  );
  const documentScannerPageRef = useRef<DocumentScannerPages | null>(null);
  const feederScanLaneRef = useRef<FeederScanLaneState>(FEEDER_SCAN_LANE_INITIAL_STATE);
  const prefetchedFeederCaptureRef = useRef<Promise<FeederCapture> | null>(null);
  const isDocumentScannerSpeedupsEnabled = useFeatureFlag(DOCUMENT_SCANNER_SPEEDUPS_FLAG);
  const isDocumentScannerContinuousFeedEnabled = useFeatureFlag(
    DOCUMENT_SCANNER_CONTINUOUS_FEED_FLAG,
  );
  const documentScannerFlagsRef = useRef({
    speedups: isDocumentScannerSpeedupsEnabled,
    continuousFeed: isDocumentScannerContinuousFeedEnabled,
  });
  documentScannerFlagsRef.current = {
    speedups: isDocumentScannerSpeedupsEnabled,
    continuousFeed: isDocumentScannerContinuousFeedEnabled,
  };
  const { data: documentScannerList } = useQuery({
    queryKey: DOCUMENT_SCANNERS_QUERY_KEY,
    queryFn: () =>
      requireDocumentScannerSessionBridge(documentScannerBridge).listDocumentScanners(),
    enabled: !!documentScannerBridge,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
  const documentScannerOptions = useMemo<DocumentScannerOption[]>(
    () => documentScannerOptionsFor(documentScannerList?.scanners ?? []),
    [documentScannerList],
  );
  const selectedDocumentScannerOption =
    cameraSource === "document-scanner"
      ? (documentScannerOptions.find((option) => option.cameraId === selectedCameraId) ??
        null)
      : null;
  const selectedDocumentScanner = selectedDocumentScannerOption?.scanner ?? null;
  const documentScannerMode =
    cameraSource === "document-scanner" ? documentScannerModeOf(selectedCameraId) : null;
  const isSimulatedDocumentScanner = !!selectedDocumentScanner?.isSimulated;
  const selectedScannerKey = selectedDocumentScanner
    ? documentScannerKey(selectedDocumentScanner)
    : null;
  const [placementsByScanner, setPlacementsByScanner] = useState<
    Record<string, FlatbedPlacement | null>
  >({});
  const flatbedPlacement =
    documentScannerMode === "flatbed" && selectedScannerKey
      ? (selectedScannerKey in placementsByScanner
          ? placementsByScanner[selectedScannerKey]
          : loadFlatbedPlacement(selectedScannerKey))
      : null;
  const flatbedPlacementRef = useRef(flatbedPlacement);
  flatbedPlacementRef.current = flatbedPlacement;
  const [feederSetupsByScanner, setFeederSetupsByScanner] = useState<
    Record<string, FeederCardSetup>
  >({});
  const feederCardSetup = useMemo(
    () =>
      selectedScannerKey
        ? (feederSetupsByScanner[selectedScannerKey] ?? loadFeederCardSetup(selectedScannerKey))
        : FEEDER_CARD_DEFAULT_SETUP,
    [selectedScannerKey, feederSetupsByScanner],
  );
  const isFeederCardSetupSaved =
    !!selectedScannerKey &&
    (selectedScannerKey in feederSetupsByScanner || hasStoredFeederCardSetup(selectedScannerKey));
  const feederCardSetupRef = useRef(feederCardSetup);
  feederCardSetupRef.current = feederCardSetup;
  const activeCollection = useOptionalActiveCollection();
  const { station, isLive } = useStation();
  const stationsCtx = useStations();
  const stationsRef = useRef(stationsCtx);
  stationsRef.current = stationsCtx;
  const stationId = station.id;
  useEffect(() => {
    if (!piRemote || !isLive) return;
    const refresh = () => void listPiCameras().then(setCameras).catch(() => {});
    refresh();
    const timer = window.setInterval(refresh, 5000);
    return () => window.clearInterval(timer);
  }, [piRemote, isLive]);
  const stationCameraIdRef = useRef(station.cameraId);
  stationCameraIdRef.current = station.cameraId;

  const [isRefreshingCameraList, setIsRefreshingCameraList] = useState(false);
  const isRefreshingCameraListRef = useRef(false);
  const refreshCameraList = useCallback(async () => {
    if (isRefreshingCameraListRef.current) return;
    isRefreshingCameraListRef.current = true;
    setIsRefreshingCameraList(true);
    try {
      await Promise.all([
        linkedPiCameraGuidRef.current
          ? listPiCameras(linkedPiCameraGuidRef.current).then(setCameras)
          : piRemote
            ? listPiCameras().then(setCameras)
            : enumerateWebcams(),
        documentScannerBridge
          ? queryClient.fetchQuery({
              queryKey: DOCUMENT_SCANNERS_QUERY_KEY,
              queryFn: () => documentScannerBridge.listDocumentScanners(),
              staleTime: 0,
            })
          : null,
      ]);
      toast.success(t("scannerMenu.cameraListRefreshed"));
    } catch {
      toast.error(t("scannerMenu.cameraListRefreshFailed"));
    } finally {
      isRefreshingCameraListRef.current = false;
      setIsRefreshingCameraList(false);
    }
  }, [piRemote, enumerateWebcams, documentScannerBridge, queryClient, t]);

  const otherStationCameraIds = useCallback(() => {
    const { stations, isStationLive } = stationsRef.current;
    const held = camerasHeldByOtherStations(stations, isStationLive, stationId);
    for (const [owner, cameraId] of cameraPreviewClaims) {
      if (owner !== stationId) held.add(cameraId);
    }
    return held;
  }, [stationId]);

  const closeDocumentScannerSession = useCallback(() => {
    const session = documentScannerSessionRef.current;
    documentScannerSessionRef.current = null;
    releaseDocumentScannerPages(documentScannerPageRef.current);
    documentScannerPageRef.current = null;
    const prefetched = prefetchedFeederCaptureRef.current;
    prefetchedFeederCaptureRef.current = null;
    void prefetched?.then(({ pages }) => releaseDocumentScannerPages(pages));
    if (session) documentScannerBridge?.closeDocumentScannerSession(session.sessionId);
  }, [documentScannerBridge]);

  const openDocumentScanner = useCallback(
    async (cameraId: string) => {
      const attempt = ++cameraStartAttemptRef.current;
      setStatus("requesting");
      setErrorMessage("");
      setCameraSource("document-scanner");
      setSelectedCameraId(cameraId);
      try {
        const bridge = requireDocumentScannerSessionBridge(documentScannerBridge);
        const { scanners } = await queryClient.fetchQuery({
          queryKey: DOCUMENT_SCANNERS_QUERY_KEY,
          queryFn: () => bridge.listDocumentScanners(),
          staleTime: Number.POSITIVE_INFINITY,
        });
        const scanner = documentScannerOptionsFor(scanners).find(
          (option) => option.cameraId === cameraId,
        )?.scanner;
        if (!scanner) throw new Error(`Document scanner ${cameraId} is not connected`);
        const session: DocumentScannerSessionState = {
          sessionId: generateScanId(),
          cameraId,
        };
        await bridge.openDocumentScannerSession({
          sessionId: session.sessionId,
          scanner: {
            scannerId: scanner.scannerId,
            scannerName: scanner.name,
            driver: scanner.driver,
          },
          keepsFeederJobOpen:
            documentScannerFlagsRef.current.continuousFeed &&
            documentScannerModeOf(cameraId) === "feeder",
        });
        if (attempt !== cameraStartAttemptRef.current) {
          bridge.closeDocumentScannerSession(session.sessionId);
          return;
        }
        documentScannerSessionRef.current = session;
        releaseDocumentScannerPages(documentScannerPageRef.current);
        documentScannerPageRef.current = null;
        feederScanLaneRef.current = FEEDER_SCAN_LANE_INITIAL_STATE;
        stationsRef.current.setStationCamera(stationId, cameraId);
        setStatus("ready");
      } catch (err) {
        if (attempt !== cameraStartAttemptRef.current) return;
        console.error("[camera] document scanner failed to open:", err);
        setErrorMessage(t("camera.documentScannerUnavailable"));
        setStatus("error");
      }
    },
    [documentScannerBridge, queryClient, stationId, t],
  );

  const captureDocumentScannerPage = useCallback(
    async (
      request: DesktopDocumentScannerCaptureRequest,
    ): Promise<{ result: DesktopDocumentScannerFeedResult; page: File | null }> => {
      const session = documentScannerSessionRef.current;
      if (!session || !documentScannerBridge) {
        return { result: { type: "error", reason: "session_closed" }, page: null };
      }
      const result = await documentScannerBridge.feedDocumentScannerCard(
        session.sessionId,
        request,
      );
      if (result.type !== "page") return { result, page: null };
      const page = new File([result.imageBytes.slice()], result.fileName, {
        type: result.mimeType,
      });
      if (request.kind === "feeder") {
        void logScannedPageSize(
          page,
          result.scanWidthMm,
          result.scanHeightMm,
          !!result.otherSide,
          result.dpi ?? SCANNER_HELPER_DPI,
        ).catch(() => {});
      }
      return { result, page };
    },
    [documentScannerBridge],
  );

  const reportFeederCardPosition = useCallback(
    (rotationDegrees: FeederCardRotationDegrees, face: ImageBitmap, dpi: number) =>
      (cardOnPage: CardContour) => {
        feederScanLaneRef.current = nextFeederScanLane(
          feederScanLaneRef.current,
          feederCardSpan({
            cardOnPage,
            pageWidthPx: face.width,
            pageHeightPx: face.height,
            rotationDegrees,
            dpi,
          }),
        );
      },
    [],
  );

  const captureFeederCardQuickly = useCallback(
    async (
      setup: FeederCardSetup,
    ): Promise<FeederCapture> => {
      const savesBackPhoto = setup.savesBackPhoto === true;
      const { result, page } = await captureDocumentScannerPage({
        kind: "feeder",
        sheetSide: setup.sheetSide,
        scansOtherSide: savesBackPhoto,
        ...(documentScannerFlagsRef.current.speedups
          ? {
              dpi: DOCUMENT_SCANNER_FAST_DPI,
              scanWidthMm: feederScanLaneRef.current.widthMm ?? undefined,
            }
          : {}),
      });
      if (!page || result.type !== "page") return { result, pages: null };
      const rotationDegrees = feederCardRotationDegrees(setup);
      const dpi = result.dpi ?? SCANNER_HELPER_DPI;
      try {
        const face = await decodeRotatedScanPage(page, rotationDegrees);
        const otherSide =
          savesBackPhoto && result.otherSide
            ? await decodeRotatedScanPage(
                new File([result.otherSide.imageBytes.slice()], result.otherSide.fileName, {
                  type: result.otherSide.mimeType,
                }),
                rotationDegrees,
              ).catch((error: unknown) => {
                face.close();
                throw error;
              })
            : null;
        return {
          result,
          pages: {
            face,
            otherSide,
            otherSideMirrorAxis: otherSideMirrorAxis(rotationDegrees),
            dpi,
            detectsCardOnce: documentScannerFlagsRef.current.speedups,
            reportCardPosition: documentScannerFlagsRef.current.speedups
              ? reportFeederCardPosition(rotationDegrees, face, dpi)
              : undefined,
          },
        };
      } catch (error) {
        console.error("[camera] decoding the feeder scan failed:", error);
        return {
          result: { type: "error", reason: "unknown", message: String(error) },
          pages: null,
        };
      }
    },
    [captureDocumentScannerPage, reportFeederCardPosition],
  );

  const captureFeederCard = useCallback(
    async (
      setup: FeederCardSetup,
    ): Promise<FeederCapture> => {
      const flags = documentScannerFlagsRef.current;
      if (flags.speedups || flags.continuousFeed) return captureFeederCardQuickly(setup);
      const { result, page } = await captureDocumentScannerPage({
        kind: "feeder",
        sheetSide: setup.sheetSide,
      });
      if (!page || result.type !== "page") return { result, pages: null };
      const rotationDegrees = feederCardRotationDegrees(setup);
      try {
        const otherSidePage = result.otherSide
          ? new File([result.otherSide.imageBytes.slice()], result.otherSide.fileName, {
              type: result.otherSide.mimeType,
            })
          : null;
        return {
          result,
          pages: {
            face: await rotateScanPage(page, rotationDegrees),
            otherSide: otherSidePage ? await rotateScanPage(otherSidePage, rotationDegrees) : null,
            otherSideMirrorAxis: otherSideMirrorAxis(rotationDegrees),
            dpi: result.dpi ?? SCANNER_HELPER_DPI,
          },
        };
      } catch (error) {
        console.error("[camera] rotating the feeder scan failed:", error);
        return {
          result: { type: "error", reason: "unknown", message: String(error) },
          pages: null,
        };
      }
    },
    [captureDocumentScannerPage, captureFeederCardQuickly],
  );

  const discardPrefetchedDocumentScannerCard = useCallback(() => {
    const prefetched = prefetchedFeederCaptureRef.current;
    prefetchedFeederCaptureRef.current = null;
    void prefetched?.then(({ pages }) => releaseDocumentScannerPages(pages));
  }, []);

  const prefetchDocumentScannerCard = useCallback(() => {
    if (prefetchedFeederCaptureRef.current || !documentScannerSessionRef.current) return;
    prefetchedFeederCaptureRef.current = captureFeederCard(feederCardSetupRef.current).catch(
      (error: unknown): FeederCapture => ({
        result: { type: "error", reason: "unknown", message: String(error) },
        pages: null,
      }),
    );
  }, [captureFeederCard]);

  const feedDocumentScannerCard = useCallback(async () => {
    const prefetched = prefetchedFeederCaptureRef.current;
    prefetchedFeederCaptureRef.current = null;
    const { result, pages } = await (prefetched ?? captureFeederCard(feederCardSetupRef.current));
    if (pages) {
      releaseDocumentScannerPages(documentScannerPageRef.current);
      documentScannerPageRef.current = pages;
    }
    return result;
  }, [captureFeederCard]);

  const testFeederCardSetup = useCallback(
    async (setup: FeederCardSetup): Promise<FeederCardSetupTestScan> => {
      const { result, page } = await captureDocumentScannerPage({
        kind: "feeder",
        sheetSide: setup.sheetSide,
      });
      if (result.type === "error") return { type: "error", reason: result.reason };
      if (!page) return { type: "error", reason: "unknown" };
      return { type: "page", unrotatedPage: page, scannedWith: setup };
    },
    [captureDocumentScannerPage],
  );

  const saveFeederCardSetup = useCallback(
    (setup: FeederCardSetup) => {
      if (!selectedScannerKey) return;
      storeFeederCardSetup(selectedScannerKey, setup);
      setFeederSetupsByScanner((previous) => ({
        ...previous,
        [selectedScannerKey]: setup,
      }));
    },
    [selectedScannerKey],
  );

  const scanFlatbedCard = useCallback(async (): Promise<DesktopDocumentScannerFeedResult> => {
    const placement = flatbedPlacementRef.current ?? FLATBED_DEFAULT_PLACEMENT;
    const { result, page } = await captureDocumentScannerPage({
      kind: "flatbed",
      scanHeightMm: flatbedScanHeightMm(placement),
    });
    if (!page || result.type !== "page") return result;
    try {
      documentScannerPageRef.current = {
        face: result.scanWidthMm
          ? await cropFlatbedPage(page, result.scanWidthMm, placement)
          : page,
        otherSide: null,
      };
    } catch (error) {
      console.error("[camera] cropping the flatbed scan failed:", error);
      return { type: "error", reason: "unknown", message: String(error) };
    }
    return result;
  }, [captureDocumentScannerPage]);

  const previewFlatbedGlass = useCallback(
    async () => (await captureDocumentScannerPage({ kind: "flatbed-preview" })).result,
    [captureDocumentScannerPage],
  );

  const saveFlatbedPlacement = useCallback(
    (placement: FlatbedPlacement) => {
      if (!selectedScannerKey) return;
      storeFlatbedPlacement(selectedScannerKey, placement);
      setPlacementsByScanner((previous) => ({
        ...previous,
        [selectedScannerKey]: placement,
      }));
    },
    [selectedScannerKey],
  );

  const takeDocumentScannerPages = useCallback(() => {
    const pages = documentScannerPageRef.current;
    documentScannerPageRef.current = null;
    return pages;
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string, persist = true) => {
      console.warn("[camera] start", { deviceId, stationId });
      if (isDocumentScannerCameraId(deviceId)) {
        if (deviceId) await openDocumentScanner(deviceId);
        return;
      }
      const attempt = ++cameraStartAttemptRef.current;
      const isSuperseded = () => attempt !== cameraStartAttemptRef.current;
      setStatus("requesting");
      setErrorMessage("");
      try {
        await loadPiHost();
        const piDevices = browserMustUsePiCamera() ? await listPiCameras() : [];
        const requested = deviceId ?? stationCameraIdRef.current ?? undefined;
        const selected = requested && isPiCameraId(requested)
          ? requested : piDevices.find((camera) => !otherStationCameraIds().has(camera.deviceId))?.deviceId;
        if (piDevices.length && !selected) {
          setErrorMessage(t("camera.allInUse"));
          setStatus("error");
          return;
        }
        const health = await readPiCameraHealth(selected);
        if (isSuperseded()) return;
        const usePi = health.status === "ready" || browserMustUsePiCamera();
        if (usePi) {
          if (health.status !== "ready") {
            setErrorMessage(t("camera.piUnavailable"));
            setStatus("error");
            return;
          }
          const mediaStream = browserMustUsePiCamera()
            ? null
            : await acquirePiRelayStream(selected);
          if (isSuperseded()) {
            stopMediaStream(mediaStream);
            return;
          }
          streamRef.current = mediaStream;
          setStream(mediaStream);
          setStatus("ready");
          setCameras(piDevices);
          setSelectedCameraId(selected ?? PI_CAMERA_DEVICE_ID);
          if (persist && (deviceId || !stationCameraIdRef.current || stationCameraIdRef.current === selected)) stationsRef.current.setStationCamera(stationId, selected ?? PI_CAMERA_DEVICE_ID);
          const range = health.focus;
          setFocusRange(range);
          setFocusDistanceState(
            health.focusMode === "manual" ? health.lensPosition ?? null : null,
          );
          setZoomRange(health.zoom);
          setZoomLevelState(health.zoom ? health.zoomLevel ?? health.zoom.min : null);
          setImageControlRanges(health.imageControlRanges);
          setImageControlValues(health.imageControlValues);
          return true;
        }

        const mediaStream = await acquireFreeStream(
          deviceId === PI_CAMERA_DEVICE_ID ? undefined : deviceId,
          otherStationCameraIds(),
          isMobile,
          cameraResolutionRef.current,
        );
        if (isSuperseded()) {
          stopMediaStream(mediaStream);
          return;
        }
        if (!mediaStream) {
          setErrorMessage(t("camera.allInUse"));
          setStatus("error");
          return;
        }
        streamRef.current = mediaStream;
        setStream(mediaStream);
        setStatus("ready");

        const track = mediaStream.getVideoTracks()[0];
        if (track) {
          const activeDeviceId = track.getSettings().deviceId ?? null;
          setSelectedCameraId(activeDeviceId);
          if (persist) stationsRef.current.setStationCamera(stationId, activeDeviceId);

          const range = focusRangeForTrack(track);
          const savedFocus = range ? loadSavedFocus(activeDeviceId) : null;
          setFocusRange(range);
          setFocusDistanceState(savedFocus);
          if (savedFocus !== null) {
            void waitForTrackSetup(track)
              .then(() => applyTrackFocus(track, savedFocus))
              .catch(() => {});
          }

          const trackZoom = zoomRangeForTrack(track);
          const savedZoom = trackZoom ? loadSavedZoom(activeDeviceId) : null;
          setZoomRange(trackZoom);
          setZoomLevelState(trackZoom ? savedZoom ?? trackZoom.min : null);
          if (trackZoom && savedZoom !== null) {
            void waitForTrackSetup(track)
              .then(() => applyZoom(track, savedZoom))
              .catch(() => {});
          }

          const trackImageControls = trackImageControlRanges(track);
          const savedImageControls = loadSavedImageControls(
            activeDeviceId,
            trackImageControls,
          );
          setImageControlRanges(trackImageControls);
          setImageControlValues(savedImageControls);
          for (const key of CAMERA_IMAGE_CONTROL_KEYS) {
            const savedValue = savedImageControls[key];
            if (savedValue === null) continue;
            void waitForTrackSetup(track)
              .then(() => applyTrackImageControl(track, key, savedValue))
              .then((appliedValue) => {
                if (streamRef.current !== mediaStream) return;
                setImageControlValues((previous) => ({
                  ...previous,
                  [key]: appliedValue,
                }));
              })
              .catch(() => {});
          }
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        setCameras(devices.filter((d) => d.kind === "videoinput"));
        return true;
      } catch (err) {
        if (isSuperseded()) return;
        console.error("[camera] starting the camera failed:", err);
        const msg =
          err instanceof DOMException && err.name === "NotAllowedError"
            ? t("camera.permissionDenied")
            : browserMustUsePiCamera()
              ? t("camera.piUnavailable")
              : t("cameraAccessError");
        setErrorMessage(msg);
        setStatus("error");
      }
    },
    [t, stationId, otherStationCameraIds, isMobile, openDocumentScanner],
  );

  const applyFocusDistance = useCallback(async (value: number | null, persist = true) => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (browserMustUsePiCamera() || (track && isPiRelayTrack(track))) {
      await applyPiFocus(value, selectedCameraId, persist, linkedPiCameraGuidRef.current);
    } else {
      if (!track) throw new Error("Camera is unavailable");
      if (selectedCameraId && track.getSettings().deviceId !== selectedCameraId)
        throw new Error("Camera selection changed");
      await applyTrackFocus(track, value);
      if (persist) saveFocus(track.getSettings().deviceId ?? null, value);
    }
    if (selectedCameraIdRef.current === selectedCameraId) setFocusDistanceState(value);
  }, [selectedCameraId]);

  const setFocusDistance = useCallback((value: number | null) => {
    const focusIsAlreadyQueued = pendingFocusDistanceRef.current !== null;
    pendingFocusDistanceRef.current = { value };
    if (focusIsAlreadyQueued) return;
    focusDistanceQueueRef.current = focusDistanceQueueRef.current.then(async () => {
      const latest = pendingFocusDistanceRef.current;
      pendingFocusDistanceRef.current = null;
      if (latest) await applyFocusDistance(latest.value);
    }).catch(() => {
      toast.error(t("cameraAccessError"));
    });
  }, [applyFocusDistance, t]);

  const setZoomLevel = useCallback((value: number) => {
    const track = streamRef.current?.getVideoTracks()[0];
    setZoomLevelState(value);
    if (browserMustUsePiCamera() || (track && isPiRelayTrack(track))) {
      void applyPiZoom(value, selectedCameraId, linkedPiCameraGuidRef.current).catch(() =>
        toast.error(t("cameraAccessError")),
      );
      return;
    }
    if (!track) return;
    void applyZoom(track, value)
      .then(() => {
        const applied = currentZoomLevel(track) ?? value;
        setZoomLevelState(applied);
        saveZoom(track.getSettings().deviceId ?? null, applied);
      })
      .catch(() => toast.error(t("cameraAccessError")));
  }, [t, selectedCameraId]);

  const imageControlRequestQueuesRef = useRef<
    Record<CameraImageControlKey, CameraImageControlRequestQueue>
  >({
    exposure: { isApplying: false, pendingChange: null },
    whiteBalance: { isApplying: false, pendingChange: null },
  });

  const changeImageControl = useCallback(
    (key: CameraImageControlKey, change: CameraImageControlChange) => {
      const track = streamRef.current?.getVideoTracks()[0];
      const usesPiCamera =
        browserMustUsePiCamera() || (!!track && isPiRelayTrack(track));
      if (!usesPiCamera && !track) return;
      if (typeof change === "number")
        setImageControlValues((previous) => ({ ...previous, [key]: change }));
      const queue = imageControlRequestQueuesRef.current[key];
      if (queue.isApplying) {
        queue.pendingChange = change;
        return;
      }
      const applyChange = (nextChange: CameraImageControlChange) => {
        queue.isApplying = true;
        const applied =
          usesPiCamera || !track
            ? applyPiImageControl(key, nextChange, selectedCameraId)
            : applyTrackImageControl(track, key, nextChange);
        void applied
          .then((value) => {
            if (selectedCameraIdRef.current !== selectedCameraId) return;
            if (queue.pendingChange === null)
              setImageControlValues((previous) => ({ ...previous, [key]: value }));
            if (!usesPiCamera && track)
              saveImageControl(track.getSettings().deviceId ?? null, key, value);
          })
          .catch(() => toast.error(t("cameraAccessError")))
          .finally(() => {
            queue.isApplying = false;
            const pendingChange = queue.pendingChange;
            queue.pendingChange = null;
            if (pendingChange !== null) applyChange(pendingChange);
          });
      };
      applyChange(change);
    },
    [t, selectedCameraId],
  );

  const {
    status: phonePairingStatus,
    phoneCapturesWhenCardSettles,
    start: startPhonePairingInternal,
    stop: stopPhonePairingInternal,
    requestCapture: requestPhoneCapture,
    sendScanRegion: sendPhoneScanRegion,
  } = usePhoneCameraCapture(activeCollection?.guid);

  const phonePairingUrl = activeCollection
    ? `${window.location.origin}${phoneCameraPath(activeCollection.guid)}`
    : null;

  useEffect(() => {
    const track = stream?.getVideoTracks()[0];
    if (!track || isPiRelayTrack(track)) return;
    void applyCameraResolution(track, cameraResolution).catch((error: unknown) =>
      console.error("[camera] changing the camera resolution failed:", error),
    );
  }, [stream, cameraResolution]);

  const releaseLocalStream = useCallback(() => {
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
  }, []);

  useEffect(() => {
    if (!piRemote || isMobile || !browserMustUsePiCamera() || !relayRequested || status !== "ready" || cameraSource !== "local" || !isPiCameraId(selectedCameraId)) return;
    const controller = new AbortController();
    let acquired: MediaStream | null = null;
    void acquirePiRelayStream(selectedCameraId ?? undefined, controller.signal).then((next) => {
      if (controller.signal.aborted) {
        stopMediaStream(next);
        return;
      }
      acquired = next;
      streamRef.current = next;
      setStream(next);
    }).catch(() => {
      if (!controller.signal.aborted) {
        setErrorMessage(t("camera.piUnavailable"));
        setStatus("error");
      }
    });
    return () => {
      controller.abort();
      if (acquired) {
        stopMediaStream(acquired);
        if (streamRef.current === acquired) {
          streamRef.current = null;
          setStream(null);
        }
      }
    };
  }, [piRemote, isMobile, relayRequested, status, cameraSource, selectedCameraId, t]);

  useEffect(() => {
    if (!linkedPiCameraGuid) return;
    const hostGuid = linkedPiCameraGuid;
    const controller = new AbortController();
    let acquired: MediaStream | null = null;
    const attempt = ++cameraStartAttemptRef.current;
    const isCurrent = () => !controller.signal.aborted && attempt === cameraStartAttemptRef.current;
    setCameraSource("local");
    setStatus("requesting");
    setErrorMessage("");
    void (async () => {
      const piDevices = await listPiCameras(hostGuid);
      const stationCamera = linkedPreviewCameraIdRef.current ?? stationCameraIdRef.current;
      const selected =
        stationCamera && piDevices.some((camera) => camera.deviceId === stationCamera)
          ? stationCamera
          : (piDevices[0]?.deviceId ?? PI_CAMERA_DEVICE_ID);
      const health = await readPiCameraHealth(selected, hostGuid);
      if (!isCurrent()) return;
      if (health.status !== "ready") throw new Error("linked Pi camera unavailable");
      acquired = acquireLinkedPiCameraStream(hostGuid, selected, controller.signal);
      streamRef.current = acquired;
      setStream(acquired);
      setCameras(piDevices);
      setSelectedCameraId(selected);
      setFocusRange(health.focus);
      setFocusDistanceState(health.focusMode === "manual" ? health.lensPosition ?? null : null);
      setZoomRange(health.zoom);
      setZoomLevelState(health.zoom ? health.zoomLevel ?? health.zoom.min : null);
      setImageControlRanges(CAMERA_IMAGE_CONTROLS_WITHOUT_RANGES);
      setImageControlValues(CAMERA_IMAGE_CONTROLS_WITHOUT_RANGES);
      setStatus("ready");
    })().catch((error: unknown) => {
      if (!isCurrent()) return;
      console.error("[camera] the linked Pi's camera failed to start:", error);
      setErrorMessage(t("camera.piUnavailable"));
      setStatus("error");
    });
    return () => {
      controller.abort();
      if (attempt === cameraStartAttemptRef.current) cameraStartAttemptRef.current += 1;
      stopMediaStream(acquired);
      if (streamRef.current === acquired) {
        streamRef.current = null;
        setStream(null);
      }
      setFocusRange(null);
      setZoomRange(null);
      setStatus("idle");
    };
  }, [linkedPiCameraGuid, linkedCameraRestart, t]);

  const stopCamera = useCallback(() => {
    if (cameraSource === "phone") {
      stopPhonePairingInternal();
    }
    cameraStartAttemptRef.current += 1;
    closeDocumentScannerSession();
    releaseLocalStream();
    setCameraSource("local");
    setStatus("idle");
    setErrorMessage("");
  }, [
    cameraSource,
    stopPhonePairingInternal,
    releaseLocalStream,
    closeDocumentScannerSession,
  ]);

  const retryCamera = useCallback(async () => {
    if (linkedPiCameraGuidRef.current) {
      setLinkedCameraRestart((count) => count + 1);
      return;
    }
    stopCamera();
    await startCamera(selectedCameraId ?? undefined);
  }, [startCamera, stopCamera, selectedCameraId]);

  const startPhonePairing = useCallback(() => {
    closeDocumentScannerSession();
    releaseLocalStream();
    setErrorMessage("");
    setCameraSource("phone");
    startPhonePairingInternal();
  }, [startPhonePairingInternal, releaseLocalStream, closeDocumentScannerSession]);

  const stopPhonePairing = useCallback(() => {
    stopPhonePairingInternal();
    setCameraSource((prev) => (prev === "phone" ? "local" : prev));
  }, [stopPhonePairingInternal]);

  const selectCamera = useCallback(
    async (deviceId: string, persist = true) => {
      if (linkedPiCameraGuidRef.current) {
        linkedPreviewCameraIdRef.current = persist ? null : deviceId;
        if (persist) stationsRef.current.setStationCamera(stationId, deviceId);
        setLinkedCameraRestart((count) => count + 1);
        return true;
      }
      const heldByOtherStations = otherStationCameraIds();
      console.warn("[camera] select", { deviceId, heldByOtherStations: [...heldByOtherStations] });
      if (heldByOtherStations.has(deviceId)) return false;
      previewingCameraRef.current = !persist;
      cameraPreviewClaims.set(stationId, deviceId);
      stopCamera();
      const ready = (await startCamera(deviceId, persist)) === true;
      if (persist || !ready) cameraPreviewClaims.delete(stationId);
      return ready;
    },
    [startCamera, stopCamera, otherStationCameraIds, stationId],
  );

  useEffect(() => {
    if (!isLive || (isMobile && !piRemote) || usesLinkedPiCamera) return;

    void startCamera(stationCameraIdRef.current ?? undefined);

    return () => {
      cameraPreviewClaims.delete(stationId);
      cameraStartAttemptRef.current += 1;
      closeDocumentScannerSession();
      releaseLocalStream();
      setStatus("idle");
    };
  }, [
    startCamera,
    stationId,
    isMobile,
    isLive,
    piRemote,
    usesLinkedPiCamera,
    releaseLocalStream,
    closeDocumentScannerSession,
  ]);

  useEffect(() => {
    if (
      !previewingCameraRef.current &&
      status === "ready" &&
      cameraSource === "local" &&
      station.cameraId &&
      selectedCameraId &&
      station.cameraId !== selectedCameraId
    ) {
      void selectCamera(station.cameraId);
    }
  }, [station.cameraId, selectedCameraId, status, cameraSource, selectCamera]);

  const { stations, isStationLive } = stationsCtx;
  const { availableCameras, camerasInUseElsewhere } = useMemo(() => {
    const taken = camerasHeldByOtherStations(
      stations,
      isStationLive,
      stationId,
    );
    return {
      availableCameras: cameras.filter((c) => !taken.has(c.deviceId)),
      camerasInUseElsewhere: cameras.filter((c) => taken.has(c.deviceId)),
    };
  }, [cameras, stations, isStationLive, stationId]);

  const contextValue = useMemo<CameraContextValue>(
    () => ({
      stream,
      claimPiCameraStream,
      claimLinkedPiCalibrationCamera,
      linkedPiCameraGuid,
      status,
      errorMessage,
      focusRange,
      focusDistance,
      zoomRange,
      zoomLevel,
      imageControlRanges,
      imageControlValues,
      cameras: availableCameras,
      camerasInUseElsewhere,
      refreshCameraList,
      isRefreshingCameraList,
      selectedCameraId,
      setFocusDistance,
      setZoomLevel,
      changeImageControl,
      applyFocusDistance,
      selectCamera,
      retryCamera,
      stopCamera,
      cameraSource,
      phonePairingStatus,
      phonePairingUrl,
      startPhonePairing,
      stopPhonePairing,
      phoneCapturesWhenCardSettles,
      requestPhoneCapture,
      sendPhoneScanRegion,
      documentScannerOptions,
      documentScannerMode,
      isSimulatedDocumentScanner,
      feedDocumentScannerCard,
      prefetchDocumentScannerCard,
      discardPrefetchedDocumentScannerCard,
      scanFlatbedCard,
      previewFlatbedGlass,
      flatbedPlacement,
      saveFlatbedPlacement,
      feederCardSetup,
      isFeederCardSetupSaved,
      saveFeederCardSetup,
      testFeederCardSetup,
      takeDocumentScannerPages,
    }),
    [
      stream,
      claimPiCameraStream,
      claimLinkedPiCalibrationCamera,
      linkedPiCameraGuid,
      status,
      errorMessage,
      focusRange,
      focusDistance,
      zoomRange,
      zoomLevel,
      imageControlRanges,
      imageControlValues,
      availableCameras,
      camerasInUseElsewhere,
      refreshCameraList,
      isRefreshingCameraList,
      selectedCameraId,
      setFocusDistance,
      setZoomLevel,
      changeImageControl,
      applyFocusDistance,
      selectCamera,
      retryCamera,
      stopCamera,
      cameraSource,
      phonePairingStatus,
      phonePairingUrl,
      startPhonePairing,
      stopPhonePairing,
      phoneCapturesWhenCardSettles,
      requestPhoneCapture,
      sendPhoneScanRegion,
      documentScannerOptions,
      documentScannerMode,
      isSimulatedDocumentScanner,
      feedDocumentScannerCard,
      prefetchDocumentScannerCard,
      discardPrefetchedDocumentScannerCard,
      scanFlatbedCard,
      previewFlatbedGlass,
      flatbedPlacement,
      saveFlatbedPlacement,
      feederCardSetup,
      isFeederCardSetupSaved,
      saveFeederCardSetup,
      testFeederCardSetup,
      takeDocumentScannerPages,
    ],
  );

  return <CameraContext value={contextValue}>{children}</CameraContext>;
}

export function useCameraContext() {
  const ctx = useContext(CameraContext);
  if (!ctx)
    throw new Error("useCameraContext must be used within a CameraProvider");
  return ctx;
}

export function useCameraPreviewStream() {
  const { stream, claimPiCameraStream } = useCameraContext();
  const isMobile = useIsMobile();
  useEffect(() => {
    if (!isMobile) return claimPiCameraStream();
  }, [claimPiCameraStream, isMobile]);
  return stream;
}
