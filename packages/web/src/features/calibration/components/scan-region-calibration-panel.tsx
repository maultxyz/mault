import { SettingsSection } from "@/components/settings-section";
import { SliderField } from "@/components/slider-field";
import { Callout } from "@/components/callout";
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
import { useCameraFrameCanvas } from "@/features/calibration/api/use-camera-frame-canvas";
import { CameraPrintingScore } from "@/features/calibration/components/camera-printing-score";
import { FoilGlintCalibration } from "@/features/calibration/components/foil-glint-calibration";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { isSystemBenchmarkRunning } from "@/features/calibration/lib/system-benchmark-activity";
import { useRegionDrag } from "@/features/calibration/api/use-region-drag";
import {
  contourToBox,
  rawContourToPortraitBox,
} from "@/features/calibration/lib/scan-region-geometry";
import { useCameraContext, useCameraPreviewStream } from "@/features/scanner/api/use-camera";
import { usePiScanMode } from "@/features/scanner/api/use-pi-scan-mode";
import { CameraFocusControl } from "@/features/scanner/components/camera-focus-control";
import { CameraImageControl } from "@/features/scanner/components/camera-image-control";
import { CAMERA_IMAGE_CONTROL_KEYS } from "@/lib/constants/scanner";
import { CameraZoomControl } from "@/features/scanner/components/camera-zoom-control";
import { PhoneCameraPairingDialog } from "@/features/scanner/components/phone-camera-pairing-dialog";
import { drawDetectionOverlay } from "@/features/scanner/lib/card-detection";
import { getDefaultCardContour } from "@magic-vault/shared";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import { useDesktopRunsVisionModels } from "@/features/scanner/lib/desktop-vision";
import {
  getOnnxRuntimeFailure,
  useExecutionProviderPreference,
} from "@/features/scanner/lib/onnx-runtime";
import {
  CAPTURE_SETTLE_DELAY_SLIDER_MAX,
  MATCHES_NEEDED_MIN,
  MATCHES_NEEDED_SLIDER_MAX,
  sliderMax,
  CALIBRATION_LIVE_DETECTION_INTERVAL_MS,
} from "@/lib/constants/calibration";
import { SCAN_REGION_PHONE_SYNC_DELAY_MS } from "@/lib/constants/timing";
import {
  IconCameraSpark,
  IconDeviceMobile,
  IconRotate,
} from "@tabler/icons-react";
import { useIsLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";
import { usePiHost } from "@/hooks/use-pi-host";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { OnnxExecutionProviderPreference } from "@/lib/interfaces/scanner";
import type {
  ScanRegionCalibrationPanelProps,
} from "@/lib/interfaces/calibration";

export function ScanRegionCalibrationPanel({
  cameraSettings,
  foilLightingSettings,
  scanRegion: region,
  captureSettleDelayMs: captureSettleDelayMsValue,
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
  const stream = useCameraPreviewStream();
  const regionRef = useRef(region);
  regionRef.current = region;

  const [executionProvider, setExecutionProvider] =
    useExecutionProviderPreference();
  const desktopRunsVisionModels = useDesktopRunsVisionModels();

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
    <SettingsSection
      dataTour="scan-region-panel"
      heading={t("scanRegionCalibrationPanel.heading")}
      description={t("scanRegionCalibrationPanel.instructions")}
    >
      <p className="-mt-2 text-xs text-foreground/70">
        {t("scanRegionCalibrationPanel.liveDetectionHint")}
      </p>

      <div className="flex flex-col md:flex-row md:items-start gap-2 md:gap-6">
        <div className="flex flex-col gap-2 w-full max-w-sm mx-auto md:mx-0">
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
              <Button variant="outline" onClick={handleConnectCamera} disabled={isConnecting}>
                <IconCameraSpark />
                {isConnecting
                  ? t("scanRegionCalibrationPanel.connecting")
                  : t("scanRegionCalibrationPanel.reconnectPiCamera", { name: linkedPi.name })}
              </Button>
            )
          ) : (
            <div className="flex gap-1.5">
              <Button
                variant="outline"
                onClick={handleConnectCamera}
                disabled={isConnecting}
                className="flex-1"
              >
                <IconCameraSpark />
                {isConnecting
                  ? t("scanRegionCalibrationPanel.connecting")
                  : isCameraActive
                    ? t("scanRegionCalibrationPanel.reconnectWebcam")
                    : t("scanRegionCalibrationPanel.connectWebcam")}
              </Button>
              {!isLinkedPiLocalSession && (
                <Button
                  variant="outline"
                  onClick={handleOpenPhonePairing}
                  className="flex-1"
                >
                  <IconDeviceMobile />
                  {cameraSource === "phone" && phonePairingStatus === "connected"
                    ? t("scanRegionCalibrationPanel.phoneCameraConnected")
                    : t("scanRegionCalibrationPanel.usePhoneAsCamera")}
                </Button>
              )}
            </div>
          )}

          {!isLinkedPiLocalSession && (
            <CameraPrintingScore
              canvasRef={canvasRef}
              region={region}
              checkBothOrientations={checkBothOrientations}
              canCapture={isCameraActive || !!phonePhotoUrl}
              showCameraControls={isCameraActive}
            />
          )}
          {foilLightingSettings.isEnabled && !linkedPiShown && !isLinkedPiLocalSession && (
            <FoilGlintCalibration
              canvasRef={canvasRef}
              drawCurrentFrame={drawCurrentFrame}
              canCapture={isCameraActive}
              draft={foilLightingSettings}
              className="max-md:hidden"
            />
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
              className="w-full"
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
          <p id={regionKeyboardHintId} className="text-xs text-foreground/70">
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

        <div className="flex flex-col gap-2 w-full max-w-sm mx-auto md:mx-0">
          <SliderField
            className="pt-2 border-t md:pt-0 md:border-t-0"
            label={t("scanRegionCalibrationPanel.captureSettleLabel")}
            description={t(
              "scanRegionCalibrationPanel.captureSettleDescription",
            )}
            valueLabel={
              isLoading ? (
                <Skeleton className="h-5 w-12 rounded-sm" />
              ) : (
                t("msValue", { value: captureSettleDelayMsValue })
              )
            }
            min={0}
            max={sliderMax(
              captureSettleDelayMsValue,
              CAPTURE_SETTLE_DELAY_SLIDER_MAX,
            )}
            step={10}
            value={captureSettleDelayMsValue}
            onValueChange={onCaptureSettleChange}
          />

          {showsStillCardTimeout && (
            <SliderField
              className="pt-2 border-t"
              label={t("scanRegionCalibrationPanel.stillCardTimeoutLabel")}
              description={t(
                "scanRegionCalibrationPanel.stillCardTimeoutDescription",
              )}
              valueLabel={
                isLoading ? (
                  <Skeleton className="h-5 w-12 rounded-sm" />
                ) : (
                  t("msValue", { value: captureStillCardTimeoutMs })
                )
              }
              min={0}
              max={sliderMax(
                captureStillCardTimeoutMs,
                CAPTURE_SETTLE_DELAY_SLIDER_MAX,
              )}
              step={10}
              value={captureStillCardTimeoutMs}
              onValueChange={onCaptureStillCardTimeoutChange}
            />
          )}

          {isCameraActive && <CameraZoomControl className="pt-2 border-t" />}

          {isCameraActive && <CameraFocusControl className="pt-2 border-t" previewOnly onFocusChange={cameraSettings.previewFocus} disabled={isLoading || cameraSettings.isCameraChanged || cameraSettings.isSaving} />}

          {isCameraActive &&
            isCameraExposureLockEnabled &&
            CAMERA_IMAGE_CONTROL_KEYS.map((controlKey) => (
              <CameraImageControl
                key={controlKey}
                controlKey={controlKey}
                className="pt-2 border-t max-md:hidden"
              />
            ))}

          <SliderField
            className="pt-2 border-t"
            label={t("scanRegionCalibrationPanel.matchesNeededLabel")}
            description={t(
              "scanRegionCalibrationPanel.matchesNeededDescription",
            )}
            valueLabel={
              isLoading ? (
                <Skeleton className="h-5 w-6 rounded-sm" />
              ) : (
                matchesNeeded
              )
            }
            min={MATCHES_NEEDED_MIN}
            max={sliderMax(matchesNeeded, MATCHES_NEEDED_SLIDER_MAX)}
            value={matchesNeeded}
            onValueChange={onMatchesNeededChange}
          />

          <div className="flex flex-col gap-2 pt-2 border-t">
            <label className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium">
                {t("scanRegionCalibrationPanel.flipCameraLabel")}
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
            </label>
            <p className="text-xs text-foreground/70">
              {t("scanRegionCalibrationPanel.flipCameraDescription")}
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t">
            <label className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium">
                {t("scanRegionCalibrationPanel.checkBothOrientationsLabel")}
              </span>
              {isLoading ? (
                <Skeleton className="h-4 w-7 shrink-0 rounded-full max-md:h-6 max-md:w-10" />
              ) : (
                <Switch
                  aria-label={t(
                    "scanRegionCalibrationPanel.checkBothOrientationsLabel",
                  )}
                  checked={checkBothOrientations}
                  onCheckedChange={onCheckBothOrientationsChange}
                />
              )}
            </label>
            <p className="text-xs text-foreground/70">
              {t("scanRegionCalibrationPanel.checkBothOrientationsDescription")}
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t">
            <p className="text-xs font-medium">
              {t("scanRegionCalibrationPanel.executionProviderLabel")}
            </p>
            <p className="text-xs text-foreground/70">
              {t(
                desktopRunsVisionModels
                  ? "scanRegionCalibrationPanel.executionProviderNative"
                  : "scanRegionCalibrationPanel.executionProviderDescription",
              )}
            </p>
            {!desktopRunsVisionModels && (
              <Select
                value={executionProvider}
                onValueChange={(value) =>
                  setExecutionProvider(value as OnnxExecutionProviderPreference)
                }
              >
                <SelectTrigger
                  className="w-full"
                  aria-label={t("scanRegionCalibrationPanel.executionProviderLabel")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wasm">
                    {t("scanRegionCalibrationPanel.executionProviderWasm")}
                  </SelectItem>
                  <SelectItem value="webgpu">
                    {t("scanRegionCalibrationPanel.executionProviderWebGpu")}
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </div>
    </SettingsSection>
  );
}
