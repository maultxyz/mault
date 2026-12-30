import { SettingsSection } from "@/components/settings-section";
import { Callout } from "@/components/callout";
import { InfoTooltip } from "@/components/info-tooltip";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useCameraCalibrationAid } from "@/features/calibration/api/use-camera-calibration-aid";
import { useCameraFrameCanvas } from "@/features/calibration/api/use-camera-frame-canvas";
import { CalibrationAidView } from "@/features/calibration/components/calibration-aid-view";
import { CalibrationAidsSection } from "@/features/calibration/components/calibration-aids-section";
import { CameraPrintingScore } from "@/features/calibration/components/camera-printing-score";
import { CaptureTimingSection } from "@/features/calibration/components/capture-timing-section";
import { FoilLightingCalibration } from "@/features/calibration/components/foil-lighting-calibration";
import { ScanRecognitionSection } from "@/features/calibration/components/scan-recognition-section";
import { SorterLedCalibrationSection } from "@/features/calibration/components/sorter-led-calibration-section";
import { SystemBenchmarkSection } from "@/features/calibration/components/system-benchmark-section";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { isSystemBenchmarkRunning } from "@/features/calibration/lib/system-benchmark-activity";
import { useRegionDrag } from "@/features/calibration/api/use-region-drag";
import {
  contourToBox,
  rawContourToPortraitBox,
} from "@/features/calibration/lib/scan-region-geometry";
import { useCameraContext, useCameraPreviewStream } from "@/features/scanner/api/use-camera";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { usePiScanMode } from "@/features/scanner/api/use-pi-scan-mode";
import { CameraFocusControl } from "@/features/scanner/components/camera-focus-control";
import { CameraImageControl } from "@/features/scanner/components/camera-image-control";
import { CAMERA_IMAGE_CONTROL_KEYS } from "@/lib/constants/scanner";
import { TorchButton } from "@/features/scanner/components/torch-button";
import { CameraZoomControl } from "@/features/scanner/components/camera-zoom-control";
import { PhoneCameraPairingDialog } from "@/features/scanner/components/phone-camera-pairing-dialog";
import { drawDetectionOverlay } from "@/features/scanner/lib/card-detection";
import { getDefaultCardContour } from "@magic-vault/shared";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import { getOnnxRuntimeFailure } from "@/features/scanner/lib/onnx-runtime";
import {
  CALIBRATION_LIVE_DETECTION_INTERVAL_MS,
  calibrationAidOpenerElementId,
} from "@/lib/constants/calibration";
import { SCAN_REGION_PHONE_SYNC_DELAY_MS } from "@/lib/constants/timing";
import {
  IconCameraSpark,
  IconDeviceMobile,
  IconRotate,
} from "@tabler/icons-react";
import { useIsLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePiHost } from "@/hooks/use-pi-host";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  CameraCalibrationAid,
  ScanRegionCalibrationPanelProps,
} from "@/lib/interfaces/calibration";

export function ScanRegionCalibrationPanel({
  onCalibrationAidOpenChange,
  cameraSettings,
  sorterLeds,
  foilLightingSettings,
  scanRegion: region,
  captureSettleDelayMs,
  captureStillCardTimeoutMs,
  matchesNeeded,
  checkBothOrientations,
  flipCamera,
  isLoading,
  onRegionChange,
  onResetRegion,
  onCaptureSettleChange,
  onCaptureStillCardTimeoutChange,
  onMatchesNeededChange,
  onCheckBothOrientationsChange,
  onFlipCameraChange,
}: ScanRegionCalibrationPanelProps) {
  const { t } = useTranslation("calibration");
  const isCameraExposureLockEnabled = useFeatureFlag("cameraExposureLock");
  const isSystemBenchmarkEnabled = useFeatureFlag("systemBenchmark");
  const isMobile = useIsMobile();
  const stream = useCameraPreviewStream();
  const regionRef = useRef(region);
  regionRef.current = region;

  const {
    status: cameraStatus,
    errorMessage,
    retryCamera,
    cameraSource,
    cameras,
    phonePairingStatus,
    phonePairingUrl,
    startPhonePairing,
    stopPhonePairing,
    requestPhoneCapture,
    sendPhoneScanRegion,
    claimLinkedPiCalibrationCamera,
    linkedPiCameraGuid,
  } = useCameraContext();
  const { linkedPi } = usePiScanMode();
  const linkedPiCalibrationOn = useFeatureFlag("linkedPiCameraCalibration");
  const isLinkedPiLocalSession = useIsLinkedPiLocalSession();
  const isStillCardTimeoutEnabled = useFeatureFlag("captureStillCardTimeout");
  const piHost = usePiHost();
  const showsStillCardTimeout =
    isStillCardTimeoutEnabled && !piHost && !linkedPi && !isLinkedPiLocalSession;
  const linkedPiShown = linkedPiCalibrationOn && !!linkedPi;
  const linkedPiNotice =
    linkedPiShown && !linkedPiCameraGuid
      ? linkedPi.connected
        ? t("scanRegionCalibrationPanel.linkedPiUpdateRequired", { name: linkedPi.name })
        : t("scanRegionCalibrationPanel.linkedPiOffline", { name: linkedPi.name })
      : null;
  useEffect(() => {
    if (linkedPiCalibrationOn) return claimLinkedPiCalibrationCamera();
  }, [linkedPiCalibrationOn, claimLinkedPiCalibrationCamera]);
  const isCameraActive = cameraSource === "local" && cameraStatus === "ready";
  const [isConnecting, setIsConnecting] = useState(false);

  const availableAids: CameraCalibrationAid[] = [];
  if (!isLinkedPiLocalSession) availableAids.push("printingCheck");
  if (
    foilLightingSettings.isEnabled &&
    !linkedPiShown &&
    !isLinkedPiLocalSession &&
    !isMobile
  ) {
    availableAids.push("foilCalibration");
  }
  const { openedAid, openAid, closeAid } = useCameraCalibrationAid(availableAids);
  const openedAidRef = useRef(openedAid);
  const isCalibrationAidOpen = openedAid !== null;
  useEffect(() => {
    onCalibrationAidOpenChange(isCalibrationAidOpen);
  }, [isCalibrationAidOpen, onCalibrationAidOpenChange]);
  useEffect(
    () => () => onCalibrationAidOpenChange(false),
    [onCalibrationAidOpenChange],
  );
  useEffect(() => {
    const previousAid = openedAidRef.current;
    openedAidRef.current = openedAid;
    if (previousAid && !openedAid) {
      document.getElementById(calibrationAidOpenerElementId(previousAid))?.focus();
    }
  }, [openedAid]);

  const handleConnectCamera = async () => {
    setIsConnecting(true);
    try {
      await retryCamera();
    } finally {
      setIsConnecting(false);
    }
  };

  const [phoneDialogOpen, setPhoneDialogOpen] = useState(false);
  const [phonePhotoUrl, setPhonePhotoUrl] = useState<string | null>(null);
  const [isCapturingPhoto, setIsCapturingPhoto] = useState(false);
  const [phoneCaptureError, setPhoneCaptureError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (cameraSource !== "phone") {
      setPhonePhotoUrl(null);
      setPhoneCaptureError(null);
    }
  }, [cameraSource]);

  const handleOpenPhonePairing = () => {
    setPhoneDialogOpen(true);
    if (phonePairingStatus === "idle" || phonePairingStatus === "error")
      startPhonePairing();
  };

  const handlePhoneDialogOpenChange = (open: boolean) => {
    setPhoneDialogOpen(open);
    if (!open && phonePairingStatus !== "connected") stopPhonePairing();
  };

  const handleDisconnectPhone = () => {
    stopPhonePairing();
    setPhoneDialogOpen(false);
  };

  const handleTakePhoto = async () => {
    setIsCapturingPhoto(true);
    setPhoneCaptureError(null);
    try {
      const dataUrl = await requestPhoneCapture();
      if (dataUrl) {
        setPhonePhotoUrl(dataUrl);
      } else {
        setPhoneCaptureError(
          t("scanRegionCalibrationPanel.phoneCaptureFailed"),
        );
      }
    } finally {
      setIsCapturingPhoto(false);
    }
  };

  const {
    videoRef,
    frameRef,
    canvasRef,
    videoSize,
    phonePhotoSize,
    drawCurrentFrame,
  } =
    useCameraFrameCanvas({ stream, phonePhotoUrl, flipCamera });
  const torch = useCameraTorch(videoRef, isCameraActive);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (cameraSource !== "phone" || phonePairingStatus !== "connected") return;
    const timeout = setTimeout(
      () => sendPhoneScanRegion(region),
      SCAN_REGION_PHONE_SYNC_DELAY_MS,
    );
    return () => clearTimeout(timeout);
  }, [region, cameraSource, phonePairingStatus, sendPhoneScanRegion]);

  const box =
    cameraSource === "phone"
      ? phonePhotoSize
        ? contourToBox(
            getDefaultCardContour(
              phonePhotoSize.width,
              phonePhotoSize.height,
              region,
            ),
            phonePhotoSize.width,
            phonePhotoSize.height,
          )
        : null
      : videoSize
        ? rawContourToPortraitBox(
            getDefaultCardContour(videoSize.width, videoSize.height, region),
            videoSize.width,
            videoSize.height,
          )
        : null;

  const regionKeyboardHintId = useId();

  const {
    handleBoxKeyDown,
    handleBoxPointerDown,
    handleResizePointerDown,
    handlePointerMove,
    handlePointerUp,
  } = useRegionDrag({
    frameRef,
    regionRef,
    cameraSource,
    box,
    onRegionChange,
  });

  const liveDetectingRef = useRef(false);
  useEffect(() => {
    if (!videoSize) return;

    const interval = setInterval(() => {
      if (
        liveDetectingRef.current ||
        openedAidRef.current !== null ||
        getOnnxRuntimeFailure() ||
        isSystemBenchmarkRunning()
      )
        return;
      const canvas = canvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      const overlayCtx = overlayCanvas?.getContext("2d");
      if (!canvas || !overlayCanvas || !overlayCtx) return;
      if (overlayCanvas.width !== canvas.width)
        overlayCanvas.width = canvas.width;
      if (overlayCanvas.height !== canvas.height)
        overlayCanvas.height = canvas.height;

      liveDetectingRef.current = true;
      detectCardCorners(canvas)
        .then((detection) => {
          overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
          if (detection.cardPresent) {
            drawDetectionOverlay(overlayCtx, {
              detected: true,
              contour: detection.contour,
              confidence: detection.confidence,
              sharpness: detection.sharpness ?? undefined,
            });
          }
        })
        .catch((err) => {
          if (!getOnnxRuntimeFailure()) {
            console.error("[calibration] live detection failed:", err);
          }
        })
        .finally(() => {
          liveDetectingRef.current = false;
        });
    }, CALIBRATION_LIVE_DETECTION_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [videoSize, canvasRef]);

  useEffect(() => {
    if (!phonePhotoSize) return;
    const canvas = canvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    const overlayCtx = overlayCanvas?.getContext("2d");
    if (!canvas || !overlayCanvas || !overlayCtx) return;
    overlayCanvas.width = canvas.width;
    overlayCanvas.height = canvas.height;

    detectCardCorners(canvas)
      .then((detection) => {
        overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
        if (detection.cardPresent) {
          drawDetectionOverlay(overlayCtx, {
            detected: true,
            contour: detection.contour,
            confidence: detection.confidence,
            sharpness: detection.sharpness ?? undefined,
          });
        }
      })
      .catch((err) =>
        console.error("[calibration] photo detection failed:", err),
      );
  }, [phonePhotoSize, canvasRef]);

  return (
    <>
      <div className={openedAid ? "hidden" : "contents"}>
        <SettingsSection
          dataTour="scan-region-panel"
          heading={t("cameraSections.setup.heading")}
          description={t("cameraSections.setup.description")}
        >
          <div className="grid gap-4 md:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-6 md:gap-y-4">
            <div className="flex flex-col gap-2 md:col-start-2 md:row-start-1 md:max-w-md">
              <h3 className="text-xs font-medium">
                {t("cameraSections.setup.sourceHeading")}
              </h3>
              <PhoneCameraPairingDialog
                open={phoneDialogOpen}
                onOpenChange={handlePhoneDialogOpenChange}
                status={phonePairingStatus}
                pairingUrl={phonePairingUrl}
                onRetry={startPhonePairing}
                onDisconnect={handleDisconnectPhone}
              />

              {linkedPiNotice && <Callout>{linkedPiNotice}</Callout>}
              {linkedPiShown ? (
                linkedPiCameraGuid && (
                  <Button
                    variant="outline"
                    className="self-start"
                    onClick={handleConnectCamera}
                    disabled={isConnecting}
                  >
                    <IconCameraSpark />
                    {isConnecting
                      ? t("scanRegionCalibrationPanel.connecting")
                      : t("scanRegionCalibrationPanel.reconnectPiCamera", { name: linkedPi.name })}
                  </Button>
                )
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    variant="outline"
                    onClick={handleConnectCamera}
                    disabled={isConnecting}
                  >
                    <IconCameraSpark />
                    {isConnecting
                      ? t("scanRegionCalibrationPanel.connecting")
                      : isCameraActive
                        ? t("scanRegionCalibrationPanel.reconnectWebcam")
                        : t("scanRegionCalibrationPanel.connectWebcam")}
                  </Button>
                  {!isLinkedPiLocalSession && (
                    <Button variant="outline" onClick={handleOpenPhonePairing}>
                      <IconDeviceMobile />
                      {cameraSource === "phone" && phonePairingStatus === "connected"
                        ? t("scanRegionCalibrationPanel.phoneCameraConnected")
                        : t("scanRegionCalibrationPanel.usePhoneAsCamera")}
                    </Button>
                  )}
                </div>
              )}

              {cameraSource === "local" && cameras.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="calibration-camera"
                    className="text-xs text-foreground/70"
                  >
                    {t("scanRegionCalibrationPanel.cameraLabel")}
                  </label>
                  <Select
                    value={cameraSettings.cameraId}
                    onValueChange={(deviceId) => {
                      if (deviceId && deviceId !== cameraSettings.cameraId) {
                        cameraSettings.setCamera(deviceId);
                      }
                    }}
                    disabled={isLoading || cameras.length < 2 || isConnecting || cameraSettings.isSaving}
                  >
                    <SelectTrigger id="calibration-camera" className="w-full">
                      <SelectValue
                        placeholder={t(
                          "scanRegionCalibrationPanel.cameraPlaceholder",
                        )}
                      >
                        {(() => {
                          const index = cameras.findIndex(
                            (cam) => cam.deviceId === cameraSettings.cameraId,
                          );
                          if (index < 0) return null;
                          return (
                            cameras[index].label ||
                            t("scanRegionCalibrationPanel.cameraFallbackLabel", {
                              index: index + 1,
                            })
                          );
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {cameras.map((cam, i) => (
                        <SelectItem key={cam.deviceId} value={cam.deviceId}>
                          {cam.label ||
                            t("scanRegionCalibrationPanel.cameraFallbackLabel", {
                              index: i + 1,
                            })}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {cameraSource === "phone" && (
                <Button
                  variant="outline"
                  onClick={handleTakePhoto}
                  disabled={phonePairingStatus !== "connected" || isCapturingPhoto}
                  className="self-start"
                >
                  <IconCameraSpark />
                  {isCapturingPhoto
                    ? t("scanRegionCalibrationPanel.capturingPhoto")
                    : phonePhotoUrl
                      ? t("scanRegionCalibrationPanel.retakePhoto")
                      : t("scanRegionCalibrationPanel.takePhoto")}
                </Button>
              )}
              {phoneCaptureError && (
                <p role="alert" className="text-sm text-destructive">
                  {phoneCaptureError}
                </p>
              )}
            </div>

            <div className="mx-auto flex w-full max-w-sm flex-col gap-2 md:col-start-1 md:row-span-2 md:row-start-1 md:mx-0 md:max-w-none">
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs font-medium">
                  {t("cameraSections.setup.scanAreaHeading")}
                </h3>
                <InfoTooltip
                  description={[
                    t("scanRegionCalibrationPanel.instructions"),
                    t("scanRegionCalibrationPanel.liveDetectionHint"),
                    t("scanRegionCalibrationPanel.regionKeyboardHint"),
                  ].join(" ")}
                />
              </div>
              <div className="relative aspect-[2.5/3.5] w-full overflow-hidden rounded-lg bg-muted">
                <video ref={videoRef} className="hidden" playsInline muted />
                <div ref={frameRef} className="absolute">
                  <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full"
                  />
                  <canvas
                    ref={overlayCanvasRef}
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  />
                  {box && (
                    <button
                      type="button"
                      aria-label={t("scanRegionCalibrationPanel.regionLabel")}
                      aria-describedby={regionKeyboardHintId}
                      className="absolute rounded-xl border-[6px] border-dashed border-white drop-shadow-[0_0_3px_rgb(0_0_0/0.9)] cursor-move touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{
                        left: `${box.left * 100}%`,
                        top: `${box.top * 100}%`,
                        width: `${box.width * 100}%`,
                        height: `${box.height * 100}%`,
                      }}
                      onKeyDown={handleBoxKeyDown}
                      onPointerDown={handleBoxPointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute -right-2.5 -bottom-2.5 size-5 rounded-full bg-white border-2 border-black/60 shadow-[0_0_4px_rgb(0_0_0/0.8)] cursor-nwse-resize touch-none"
                        onPointerDown={handleResizePointerDown}
                      />
                    </button>
                  )}
                </div>
                {cameraSource === "phone"
                  ? !phonePhotoUrl && (
                      <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
                        <p className="text-xs text-foreground/70">
                          {phonePairingStatus === "connected"
                            ? t("scanRegionCalibrationPanel.takePhotoPrompt")
                            : t("scanRegionCalibrationPanel.waitingForPhone")}
                        </p>
                      </div>
                    )
                  : !isCameraActive && (
                      <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
                        <p className="text-xs text-foreground/70">
                          {errorMessage ||
                            t("scanRegionCalibrationPanel.waitingForCamera")}
                        </p>
                      </div>
                    )}
              </div>
              <p id={regionKeyboardHintId} className="sr-only">
                {t("scanRegionCalibrationPanel.regionKeyboardHint")}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={onResetRegion}
                  title={t("scanRegionCalibrationPanel.resetToDefault")}
                >
                  <IconRotate />
                  <span className="sr-only">
                    {t("scanRegionCalibrationPanel.resetToDefault")}
                  </span>
                </Button>
                {isLoading ? (
                  <div className="flex flex-1 flex-col gap-1.5">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                ) : (
                  <p className="text-xs text-foreground/70 flex-1">
                    {t("scanRegionCalibrationPanel.currentSummary", {
                      coverage: Math.round(region.coverage * 100),
                      offsetX: Math.round(region.offsetX * 100),
                      offsetY: Math.round(region.offsetY * 100),
                    })}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t pt-4 md:col-start-2 md:row-start-2 md:max-w-md">
              <h3 className="text-xs font-medium">
                {t("cameraSections.setup.pictureHeading")}
              </h3>
              <TorchButton torch={torch} className="self-start" />
              {isCameraActive && <CameraZoomControl />}
              {isCameraActive && (
                <CameraFocusControl
                  previewOnly
                  onFocusChange={cameraSettings.previewFocus}
                  disabled={isLoading || cameraSettings.isCameraChanged || cameraSettings.isSaving}
                />
              )}
              {isCameraActive &&
                isCameraExposureLockEnabled &&
                CAMERA_IMAGE_CONTROL_KEYS.map((controlKey) => (
                  <CameraImageControl
                    key={controlKey}
                    controlKey={controlKey}
                    className="max-md:hidden"
                  />
                ))}
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium">
                  {t("scanRegionCalibrationPanel.flipCameraLabel")}
                  <InfoTooltip
                    description={t("scanRegionCalibrationPanel.flipCameraDescription")}
                  />
                </span>
                {isLoading ? (
                  <Skeleton className="h-4 w-7 shrink-0 rounded-full max-md:h-6 max-md:w-10" />
                ) : (
                  <Switch
                    aria-label={t("scanRegionCalibrationPanel.flipCameraLabel")}
                    checked={flipCamera}
                    onCheckedChange={onFlipCameraChange}
                  />
                )}
              </div>
            </div>
          </div>
        </SettingsSection>

        <SorterLedCalibrationSection draft={sorterLeds} />

        <CaptureTimingSection
          captureSettleDelayMs={captureSettleDelayMs}
          captureStillCardTimeoutMs={captureStillCardTimeoutMs}
          matchesNeeded={matchesNeeded}
          showsStillCardTimeout={showsStillCardTimeout}
          isLoading={isLoading}
          onCaptureSettleChange={onCaptureSettleChange}
          onCaptureStillCardTimeoutChange={onCaptureStillCardTimeoutChange}
          onMatchesNeededChange={onMatchesNeededChange}
        />

        <ScanRecognitionSection
          checkBothOrientations={checkBothOrientations}
          isLoading={isLoading}
          onCheckBothOrientationsChange={onCheckBothOrientationsChange}
        />

        <CalibrationAidsSection aids={availableAids} onOpenAid={openAid} />

        {isSystemBenchmarkEnabled && !isLinkedPiLocalSession && (
          <SystemBenchmarkSection />
        )}
      </div>

      {openedAid === "printingCheck" && (
        <CalibrationAidView
          title={t("cameraSections.aids.printingCheck.title")}
          description={t("cameraSections.aids.printingCheck.description")}
          onClose={closeAid}
        >
          <CameraPrintingScore
            canvasRef={canvasRef}
            region={region}
            checkBothOrientations={checkBothOrientations}
            canCapture={isCameraActive || !!phonePhotoUrl}
            showCameraControls={isCameraActive}
            torch={torch}
          />
        </CalibrationAidView>
      )}
      {openedAid === "foilCalibration" && (
        <CalibrationAidView
          title={t("cameraSections.aids.foilCalibration.title")}
          description={t("foilLightingCalibration.description")}
          onClose={closeAid}
        >
          <FoilLightingCalibration
            canvasRef={canvasRef}
            drawCurrentFrame={drawCurrentFrame}
            canCapture={isCameraActive}
            draft={foilLightingSettings}
          />
        </CalibrationAidView>
      )}
    </>
  );
}
