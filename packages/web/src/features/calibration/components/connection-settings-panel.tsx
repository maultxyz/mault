import { InfoTooltip } from "@/components/info-tooltip";
import { SettingsSection } from "@/components/settings-section";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import type { DeviceTogglePanelProps } from "@/lib/interfaces/calibration";
import { useTranslation } from "react-i18next";

export function ConnectionSettingsPanel({
  values,
  isLoaded,
  onChange,
}: DeviceTogglePanelProps) {
  const { t } = useTranslation("calibration");

  return (
    <SettingsSection heading={t("connectionSettings.title")}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium">
            {t("connectionSettings.autoConnectLabel")}
            <InfoTooltip description={t("connectionSettings.autoConnectDescription")} />
          </span>
          {isLoaded ? (
            <Switch
              aria-label={t("connectionSettings.autoConnectLabel")}
              checked={values.autoConnect}
              onCheckedChange={(checked) => onChange("autoConnect", checked)}
            />
          ) : (
            <Skeleton className="h-4 w-7 shrink-0 rounded-full max-md:h-6 max-md:w-10" />
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium">
            {t("connectionSettings.testOnConnectLabel")}
            <InfoTooltip description={t("connectionSettings.testOnConnectDescription")} />
          </span>
          {isLoaded ? (
            <Switch
              aria-label={t("connectionSettings.testOnConnectLabel")}
              checked={values.testOnConnect}
              onCheckedChange={(checked) => onChange("testOnConnect", checked)}
            />
          ) : (
            <Skeleton className="h-4 w-7 shrink-0 rounded-full max-md:h-6 max-md:w-10" />
          )}
        </div>
      </div>
    </SettingsSection>
  );
}
