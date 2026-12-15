import { useQuery } from "@tanstack/react-query";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { SwitchRow } from "@/components/ui/switch-row";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import type { OrgSettingsDraftSectionProps } from "@/lib/interfaces/settings";

export function SorterLedsSettingSection({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const isSorterLedSettingShown =
    billing.data?.featureFlags?.sorterLeds === true && billing.data?.featureFlags?.sorterLedControls === true;
  const disabled = draft.isLoading || draft.isSaving;
  if (!isSorterLedSettingShown) return null;
  return (
    <SettingsSection title={t("settings.sorterLeds.heading")} description={t("settings.sorterLeds.description")}>
      <Controller
        control={draft.control}
        name="scanLedsEnabled"
        render={({ field }) => (
          <SwitchRow
            title={t("settings.sorterLeds.toggleLabel")}
            value={field.value}
            disabled={disabled}
            onValueChange={field.onChange}
          />
        )}
      />
    </SettingsSection>
  );
}

export function DeployPauseSettingSection({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation();
  const disabled = draft.isLoading || draft.isSaving;
  return (
    <SettingsSection title={t("settings.deployPause.heading")} description={t("settings.deployPause.description")}>
      <Controller
        control={draft.control}
        name="pauseScanningOnDeploy"
        render={({ field }) => (
          <SwitchRow title={t("settings.deployPause.toggleLabel")} value={field.value} disabled={disabled} onValueChange={field.onChange} />
        )}
      />
    </SettingsSection>
  );
}
