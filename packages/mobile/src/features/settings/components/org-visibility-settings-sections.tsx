import { useQuery } from "@tanstack/react-query";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Callout } from "@/components/ui/callout";
import { SwitchRow } from "@/components/ui/switch-row";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import type { OrgSettingsDraftSectionProps } from "@/lib/interfaces/settings";

export function OrgVisibilitySettingsSections({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation();
  const disabled = draft.isLoading || draft.isSaving;
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const isScanImageWatermarkSettingEnabled = billing.data?.featureFlags?.scanImageWatermarkSetting === true;
  return (
    <>
      <SettingsSection title={t("settings.leaderboard.heading")} description={t("settings.leaderboard.description")}>
        {!draft.isLoading && !draft.canManageOrgSettings ? (
          <Callout tone="info" title={t("settings.business.managersOnly")} />
        ) : null}
        <Controller
          control={draft.control}
          name="leaderboardOptIn"
          render={({ field }) => (
            <SwitchRow title={t("settings.leaderboard.toggleLabel")} value={field.value} disabled={disabled || !draft.canManageOrgSettings} onValueChange={field.onChange} />
          )}
        />
      </SettingsSection>
      {isScanImageWatermarkSettingEnabled ? (
        <SettingsSection
          title={t("settings.scanImageWatermark.heading")}
          description={t("settings.scanImageWatermark.description")}
        >
          {!draft.isLoading && !draft.canManageOrgSettings ? (
            <Callout tone="info" title={t("settings.business.managersOnly")} />
          ) : null}
          <Controller
            control={draft.control}
            name="watermarkScanImageDownloads"
            render={({ field }) => (
              <SwitchRow
                title={t("settings.scanImageWatermark.toggleLabel")}
                value={field.value}
                disabled={disabled || !draft.canManageOrgSettings}
                onValueChange={field.onChange}
              />
            )}
          />
        </SettingsSection>
      ) : null}
    </>
  );
}
