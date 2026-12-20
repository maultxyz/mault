import { InfoTooltip } from "@/components/info-tooltip";
import { SettingsSection } from "@/components/settings-section";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useDesktopRunsVisionModels } from "@/features/scanner/lib/desktop-vision";
import { useExecutionProviderPreference } from "@/features/scanner/lib/onnx-runtime";
import type { ScanRecognitionSectionProps } from "@/lib/interfaces/calibration";
import type { OnnxExecutionProviderPreference } from "@/lib/interfaces/scanner";
import { useTranslation } from "react-i18next";

export function ScanRecognitionSection({
  checkBothOrientations,
  isLoading,
  onCheckBothOrientationsChange,
}: ScanRecognitionSectionProps) {
  const { t } = useTranslation("calibration");
  const [executionProvider, setExecutionProvider] =
    useExecutionProviderPreference();
  const desktopRunsVisionModels = useDesktopRunsVisionModels();

  return (
    <SettingsSection
      heading={t("cameraSections.recognition.heading")}
      description={t("cameraSections.recognition.description")}
    >
      <div className="grid gap-4 md:grid-cols-2 md:gap-x-6 md:gap-y-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium">
              {t("scanRegionCalibrationPanel.checkBothOrientationsLabel")}
              <InfoTooltip description={t("scanRegionCalibrationPanel.checkBothOrientationsDescription")} />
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
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium">
            {t("scanRegionCalibrationPanel.executionProviderLabel")}
            <InfoTooltip
              description={t(
                desktopRunsVisionModels
                  ? "scanRegionCalibrationPanel.executionProviderNative"
                  : "scanRegionCalibrationPanel.executionProviderDescription",
              )}
            />
          </div>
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
    </SettingsSection>
  );
}
