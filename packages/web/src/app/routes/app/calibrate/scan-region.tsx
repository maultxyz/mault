import { useDevice } from "@/features/calibration/api/use-device";
import { useCameraSettingsDraft } from "@/features/calibration/api/use-camera-settings-draft";
import { useSorterLedDraft } from "@/features/calibration/api/use-sorter-led-draft";
import { useFoilGlintSettingsDraft } from "@/features/calibration/api/use-foil-glint-settings-draft";
import { SorterLedCalibrationSection } from "@/features/calibration/components/sorter-led-calibration-section";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import { useTranslation } from "react-i18next";
import { SaveBar } from "@/components/save-bar";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useCalibrationOutletContext } from "@/app/routes/app/calibrate/layout";
import { ScanRegionCalibrationPanel } from "@/features/calibration/components/scan-region-calibration-panel";
import { SystemBenchmarkSection } from "@/features/calibration/components/system-benchmark-section";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";

export default function CalibrateScanRegionPage() {
  const device = useDevice();
  return <CameraSettingsPage key={device?.guid ?? "unbound"} />;
}

function CameraSettingsPage() {
  const cameraSettings = useCameraSettingsDraft();
  const sorterLeds = useSorterLedDraft();
  const foilLightingSettings = useFoilGlintSettingsDraft();
  const toast = useStationToast();
  const { t } = useTranslation("calibration");
  const isSystemBenchmarkEnabled = useFeatureFlag("systemBenchmark");
  const isLinkedPiLocalSession = useIsLinkedPiLocalSession();
  const {
    scanRegion,
    captureSettleDelayMs,
    captureStillCardTimeoutMs,
    matchesNeeded,
    checkBothOrientations,
    flipCamera,
    isDeviceLoading,
    handleScanRegionChange,
    handleResetScanRegion,
    handleCaptureSettleChange,
    handleCaptureStillCardTimeoutChange,
    handleMatchesNeededChange,
    handleCheckBothOrientationsChange,
    handleFlipCameraChange,
    isScanRegionSectionDirty,
    isSavingScanRegion,
    handleSaveScanRegion,
    handleDiscardScanRegion,
  } = useCalibrationOutletContext();

  const save = async () => {
    try {
      await cameraSettings.commit();
      await sorterLeds.commit();
      await foilLightingSettings.commit();
      if (isScanRegionSectionDirty) await handleSaveScanRegion();
      else toast.success(t("useCalibrationPage.toasts.calibrationSaved"));
    } catch {
      toast.error(t("useCalibrationPage.toasts.saveCalibrationFailed"));
    }
  };
  const discard = async () => {
    try {
      await cameraSettings.discard();
      sorterLeds.discard();
      foilLightingSettings.discard();
      handleDiscardScanRegion();
    } catch (error) {
      toast.error(t("useCalibrationPage.toasts.saveCalibrationFailed"));
      throw error;
    }
  };
  const isDirty =
    isScanRegionSectionDirty ||
    cameraSettings.isDirty ||
    sorterLeds.isDirty ||
    foilLightingSettings.isDirty;

  return (
    <>
      <ScanRegionCalibrationPanel
        cameraSettings={cameraSettings}
        foilLightingSettings={foilLightingSettings}
        scanRegion={scanRegion}
        captureSettleDelayMs={captureSettleDelayMs}
        captureStillCardTimeoutMs={captureStillCardTimeoutMs}
        matchesNeeded={matchesNeeded}
        checkBothOrientations={checkBothOrientations}
        flipCamera={flipCamera}
        isLoading={isDeviceLoading}
        onRegionChange={handleScanRegionChange}
        onResetRegion={handleResetScanRegion}
        onCaptureSettleChange={handleCaptureSettleChange}
        onCaptureStillCardTimeoutChange={handleCaptureStillCardTimeoutChange}
        onMatchesNeededChange={handleMatchesNeededChange}
        onCheckBothOrientationsChange={handleCheckBothOrientationsChange}
        onFlipCameraChange={handleFlipCameraChange}
      />
      <SorterLedCalibrationSection draft={sorterLeds} />
      {isSystemBenchmarkEnabled && !isLinkedPiLocalSession && (
        <SystemBenchmarkSection />
      )}

      <SaveBar
        show={isDirty}
        onSave={() => void save()}
        isSaving={
          isSavingScanRegion ||
          cameraSettings.isSaving ||
          sorterLeds.isSaving ||
          foilLightingSettings.isSaving
        }
        onDiscard={() => void discard().catch(() => {})}
      />
      <UnsavedChangesGuard
        isDirty={isDirty}
        onDiscard={discard}
      />
    </>
  );
}
