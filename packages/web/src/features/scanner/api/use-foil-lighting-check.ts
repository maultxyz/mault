import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { useCollections } from "@/features/collections/api/use-collections";
import { useDevice } from "@/features/calibration/api/use-device";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import {
  applyTrackImageControl,
  clampToCameraRange,
  trackImageControlRange,
} from "@/features/scanner/lib/camera-image-controls";
import { encodeImageAsJpeg } from "@/features/scanner/lib/encode-image-data";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useSerial } from "@/features/scanner/api/use-serial";
import { useSorterLedControl } from "@/features/scanner/api/use-sorter-led-control";
import { parseFirmwareLedStates } from "@/features/admin/lib/kit-led-states";
import {
  FOIL_LIGHTING_COMMAND_TIMEOUT_MS,
  FOIL_LIGHTING_IDLE_RETRY_MS,
  FOIL_LIGHTING_IDLE_WAIT_MAX_MS,
} from "@/lib/constants/calibration";
import { delay } from "@/lib/delay";
import { scanLog } from "@/lib/scan-log";
import {
  logFoilLightingCamera,
  logFoilLightingFrame,
  logFoilLightingLedUpdate,
  logFoilLightingStripAtStart,
} from "@/features/scanner/lib/foil-lighting-log";
import {
  FOIL_COLOR_SHIFT_MAP_JPEG_QUALITY,
  GET_LEDS_COMMAND,
  SORTER_LED_DEFAULT_BRIGHTNESS,
  executeScanFoilLighting,
  finishRegionsForCard,
  foilColorShiftMapImage,
  foilLightingDetectionCameraExposure,
  foilLightingSettingsForGame,
  sorterLedCommands,
  parseSerialReply,
  needsFoilLightingCheck,
  supportsSorterLeds,
  type FoilLightingCheck,
} from "@magic-vault/shared";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef } from "react";

export function useFoilLightingCheck(): FoilLightingCheck | undefined {
  const isMobile = useIsMobile();
  const isFoilLightingDetectionEnabled = useFeatureFlag("foilLightingDetection");
  const isFinishRegionEnabled = useFeatureFlag("foilColorShiftMap");
  const checksUncertainReadings = useFeatureFlag("foilReadingChecks");
  const { isReady, firmwareVersion, sendRequest, runWhenIdle } = useSerial();
  const { imageControlValues, stream } = useCameraContext();
  const isSorterLedsEnabled = useFeatureFlag("sorterLeds");
  const device = useDevice();
  const { forceFoilType } = useScannedCards();
  const { isOn: isScanLightingOn } = useSorterLedControl();
  const { activeCollection } = useCollections();
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(
    orgSettingsQueryOptions(activeOrg?.id),
  );
  const detectionSettings = foilLightingSettingsForGame(
    device,
    activeCollection?.game?.key,
  );
  const isEnabled =
    isFoilLightingDetectionEnabled &&
    !isMobile &&
    orgSettings?.foilLightingCheckEnabled === true &&
    detectionSettings !== null;

  const latest = {
    isReady,
    firmwareVersion,
    sendRequest,
    runWhenIdle,
    scanCameraExposure: imageControlValues.exposure,
    stream,
    isSorterLedsEnabled,
    isFinishRegionEnabled,
    checksUncertainReadings,
    isScanLightingOn,
    scanLightingBrightness:
      device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS,
    detectionSettings: detectionSettings ?? undefined,
    forceFoilType,
    gameKey: activeCollection?.game?.key ?? null,
    isFoilStarDetectionEnabled: orgSettings?.foilStarDetectionEnabled ?? false,
  };
  const latestRef = useRef(latest);
  latestRef.current = latest;

  const check = useMemo<FoilLightingCheck>(() => ({
    isNeededFor: (card, printedFoilMarker) =>
      needsFoilLightingCheck({
        forceFoilType: latestRef.current.forceFoilType,
        foilOnlyFoilType:
          latestRef.current.isFinishRegionEnabled &&
          finishRegionsForCard(card, card.gameKey ?? latestRef.current.gameKey)
            ? null
            : card.foilOnlyFoilType,
        hasNoFoilPrinting: card.hasNoFoilPrinting,
        isFoilAlreadyDetected:
          latestRef.current.isFoilStarDetectionEnabled &&
          printedFoilMarker?.marker === "star",
      }),
    run: async (captureCard, isActive) => {
      const current = latestRef.current;
      const sendLedCommand = async (command: object): Promise<string> => {
        const result = await current.sendRequest(
          command,
          FOIL_LIGHTING_COMMAND_TIMEOUT_MS,
        );
        if (!result.sent || !result.line) throw new Error("no reply");
        return result.line;
      };
      const startedAtMs = performance.now();
      const cameraTrack = current.stream?.getVideoTracks()[0];
      const scanCameraExposure = current.scanCameraExposure;
      const exposureRange = cameraTrack
        ? trackImageControlRange(cameraTrack, "exposure")
        : null;
      const applyCameraExposure = async (exposure: number) => {
        if (!cameraTrack) return;
        const appliedExposure = await applyTrackImageControl(
          cameraTrack,
          "exposure",
          exposure,
        );
        scanLog(
          `[foil-lighting] +${Math.round(performance.now() - startedAtMs)} ms camera exposure ${appliedExposure}`,
        );
      };
      const detectionCameraExposure =
        exposureRange && scanCameraExposure !== null
          ? clampToCameraRange(
              foilLightingDetectionCameraExposure(
                current.detectionSettings,
                scanCameraExposure,
              ),
              exposureRange,
            )
          : null;
      logFoilLightingCamera(current.stream);
      const skipReason = !current.gameKey
        ? "the collection has no single game"
        : !current.isReady
          ? "sorter not ready"
          : scanCameraExposure === null
            ? "camera exposure is on auto"
            : !supportsSorterLeds(current.firmwareVersion)
              ? "firmware has no LED strips"
              : null;
      if (skipReason) {
        scanLog(`[foil-lighting] skipped: ${skipReason}`);
        return null;
      }
      const isStillActive = () =>
        latestRef.current.isReady && (isActive?.() ?? true);
      const runOnceSorterIsIdle = async <T,>(
        task: () => Promise<T>,
      ): Promise<{ result: T } | null> => {
        const deadline = performance.now() + FOIL_LIGHTING_IDLE_WAIT_MAX_MS;
        for (;;) {
          const outcome = await current.runWhenIdle(async () => ({
            result: await task(),
          }));
          if (outcome) return outcome;
          if (!isStillActive()) {
            scanLog("[foil-lighting] skipped: scan ended while the sorter was busy");
            return null;
          }
          if (performance.now() >= deadline) {
            scanLog(
              `[foil-lighting] skipped: sorter stayed busy for ${FOIL_LIGHTING_IDLE_WAIT_MAX_MS} ms`,
            );
            return null;
          }
          await delay(FOIL_LIGHTING_IDLE_RETRY_MS);
        }
      };
      let colorShiftMapUrl: string | null = null;
      try {
        const idleOutcome = await runOnceSorterIsIdle(() =>
          executeScanFoilLighting({
            gameKey: current.gameKey,
            forceFoilType: current.forceFoilType,
            isReady: current.isReady,
            firmwareVersion: current.firmwareVersion,
            isCameraExposureLocked: scanCameraExposure !== null,
            detectionSettings: current.detectionSettings,
            measuresFinishRegions: current.isFinishRegionEnabled,
            checksUncertainReadings: current.checksUncertainReadings,
            onColorShiftMap: current.isFinishRegionEnabled
              ? (map) => {
                  colorShiftMapUrl = encodeImageAsJpeg(
                    foilColorShiftMapImage(
                      map,
                      current.detectionSettings?.colorShiftThreshold,
                    ),
                    map.width,
                    FOIL_COLOR_SHIFT_MAP_JPEG_QUALITY,
                  );
                }
              : undefined,
            applyDetectionCameraExposure:
              detectionCameraExposure !== null &&
              detectionCameraExposure !== scanCameraExposure
                ? () => applyCameraExposure(detectionCameraExposure)
                : undefined,
            restoreScanCameraExposure:
              scanCameraExposure === null
                ? undefined
                : () => applyCameraExposure(scanCameraExposure),
            readLedStates: async () => {
              const ledStates = parseFirmwareLedStates(
                await sendLedCommand(GET_LEDS_COMMAND),
              );
              if (!ledStates) throw new Error("unreadable LED states");
              logFoilLightingStripAtStart(ledStates);
              return ledStates;
            },
            sendLedUpdate: async (update) => {
              logFoilLightingLedUpdate(startedAtMs, update);
              const reply = parseSerialReply(
                await sendLedCommand({ setLed: update }),
              );
              if (reply?.status !== "ok") throw new Error("LED command refused");
            },
            captureCard: async (isSettlingProbe) => {
              const card = await captureCard(isSettlingProbe);
              logFoilLightingFrame(startedAtMs, card);
              return card;
            },
            delay,
            isActive: isStillActive,
            scanLightingAfterDetection: () =>
              latestRef.current.isSorterLedsEnabled
                ? sorterLedCommands({
                    isOn: latestRef.current.isScanLightingOn,
                    brightness: latestRef.current.scanLightingBrightness,
                  }).map((command) => command.setLed)
                : null,
          }),
        );
        if (!idleOutcome) return null;
        const detection = idleOutcome.result;
        if (!detection) {
          scanLog("[foil-lighting] no result: the check was cancelled before it finished");
          return null;
        }
        if (detection.timing) {
          scanLog(
            `[foil-lighting] took ${detection.timing.totalMs} ms, ${detection.timing.settleTimeoutCount} lightings never settled`,
          );
        }
        if (detection.colorShiftMeasurement) {
          scanLog(
            `[foil-lighting] mean color shift ${detection.colorShiftMeasurement.meanColorShift.toFixed(4)} score ${detection.foilScore?.toFixed(2)} foil ${detection.isFoilDetected}${detection.isUncertain ? ", still unclear after a second reading" : ""}`,
          );
          const regions =
            detection.colorShiftMeasurement.finishRegionsByOrientation?.upright;
          if (regions) {
            scanLog(
              `[foil-lighting] artwork color shift ${regions.artColorShift.toFixed(4)} outside ${regions.outsideArtColorShift.toFixed(4)} foil region ${regions.foilRegion ?? "unclear"}`,
            );
          }
        }
        if (colorShiftMapUrl && detection.colorShiftMeasurement) {
          return {
            ...detection,
            colorShiftMeasurement: {
              ...detection.colorShiftMeasurement,
              mapImageUrl: colorShiftMapUrl,
            },
          };
        }
        return detection;
      } catch (error) {
        scanLog(
          `[foil-lighting] failed: ${error instanceof Error ? error.message : "unknown error"}`,
        );
        return null;
      }
    },
  }), []);

  return isEnabled ? check : undefined;
}
