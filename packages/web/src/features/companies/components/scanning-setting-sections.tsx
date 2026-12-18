import { Callout } from "@/components/callout";
import { SettingsSection } from "@/components/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { devicesQueryOptions } from "@/features/calibration/api/devices";
import { useOrg } from "@/features/companies/api/use-organization";
import { useScanningSettingsVisibility } from "@/features/companies/api/use-scanning-settings-visibility";
import { CorrectionAutoCloseSetting } from "@/features/scanner/components/correction-auto-close-setting";
import { CONTROL_CARDS_PATH } from "@/lib/constants/control-cards";
import { SECOND_ATTEMPT_SETTING_FIELDS } from "@/lib/constants/settings";
import type { OrgSettingsDraftSectionProps } from "@/lib/interfaces/settings";
import { IconQrcode } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import i18n from "i18next";
import { Controller, useController, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function OcrSettingSection({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation("settings");
  const disabled = draft.isLoading || draft.isSaving;
  const ocrEnabled = useWatch({ control: draft.control, name: "ocrEnabled" });
  return (
    <SettingsSection heading={t("ocr.heading")} description={t("ocr.description")}>
      <div className="flex flex-col gap-3 md:gap-2">
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm">{t("ocr.toggleLabel")}</span>
          <Controller
            control={draft.control}
            name="ocrEnabled"
            render={({ field }) => (
              <Switch
                aria-label={t("ocr.toggleLabel")}
                checked={field.value}
                disabled={disabled}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span className="flex flex-col gap-0.5">
            <span className="text-sm">{t("ocr.highAccuracyToggleLabel")}</span>
            <span className="text-xs text-foreground/70">{t("ocr.highAccuracyDescription")}</span>
          </span>
          <Controller
            control={draft.control}
            name="highAccuracyScans"
            render={({ field }) => (
              <Switch
                aria-label={t("ocr.highAccuracyToggleLabel")}
                checked={field.value}
                disabled={disabled || !ocrEnabled}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </label>
      </div>
    </SettingsSection>
  );
}

export function FoilDetectionSettingSection({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation("settings");
  const visibility = useScanningSettingsVisibility();
  const disabled = draft.isLoading || draft.isSaving;
  const { field: nudgeField } = useController({ control: draft.control, name: "foilDetectionEnabled" });
  const { field: lightingField } = useController({
    control: draft.control,
    name: "foilLightingCheckEnabled",
  });
  const { field: glintField } = useController({
    control: draft.control,
    name: "foilGlintCheckEnabled",
  });
  const { activeOrg } = useOrg();
  const { data: devices } = useQuery({
    ...devicesQueryOptions(activeOrg?.id),
    enabled: !!activeOrg && visibility.showsFoilGlintCheck && glintField.value,
  });
  const uncalibratedSorterNames = (devices ?? [])
    .filter((device) => !device.foilLightingSettings)
    .map((device) => device.name);
  return (
    <SettingsSection
      heading={t("foilDetection.heading")}
      badge={<Badge variant="outline">{t("foilDetection.badge")}</Badge>}
      description={t("foilDetection.description")}
    >
      <div className="flex flex-col gap-3 md:gap-2">
        <label className="flex items-center justify-between gap-3">
          <span className="flex flex-col gap-0.5">
            <span className="text-sm">{t("foilDetection.starToggleLabel")}</span>
            <span className="text-xs text-foreground/70">{t("foilDetection.starToggleDescription")}</span>
          </span>
          <Controller
            control={draft.control}
            name="foilStarDetectionEnabled"
            render={({ field }) => (
              <Switch
                aria-label={t("foilDetection.starToggleLabel")}
                checked={field.value}
                disabled={disabled}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </label>
        {visibility.showsFoilMachineChecks && (
          <label className="flex items-center justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm">{t("foilDetection.toggleLabel")}</span>
              <span className="text-xs text-foreground/70">{t("foilDetection.nudgeToggleDescription")}</span>
            </span>
            <Switch
              aria-label={t("foilDetection.toggleLabel")}
              checked={nudgeField.value}
              disabled={disabled}
              onCheckedChange={(checked) => {
                nudgeField.onChange(checked);
                if (checked) {
                  lightingField.onChange(false);
                  glintField.onChange(false);
                }
              }}
            />
          </label>
        )}
        {visibility.showsFoilLightingCheck && (
          <label className="flex items-center justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm">{t("foilDetection.lightingToggleLabel")}</span>
              <span className="text-xs text-foreground/70">{t("foilDetection.lightingToggleDescription")}</span>
            </span>
            <Switch
              aria-label={t("foilDetection.lightingToggleLabel")}
              checked={lightingField.value}
              disabled={disabled}
              onCheckedChange={(checked) => {
                lightingField.onChange(checked);
                if (checked) {
                  nudgeField.onChange(false);
                  glintField.onChange(false);
                }
              }}
            />
          </label>
        )}
        {visibility.showsFoilGlintCheck && (
          <label className="flex items-center justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm">{t("foilDetection.glintToggleLabel")}</span>
              <span className="text-xs text-foreground/70">{t("foilDetection.glintToggleDescription")}</span>
            </span>
            <Switch
              aria-label={t("foilDetection.glintToggleLabel")}
              checked={glintField.value}
              disabled={disabled}
              onCheckedChange={(checked) => {
                glintField.onChange(checked);
                if (checked) {
                  nudgeField.onChange(false);
                  lightingField.onChange(false);
                }
              }}
            />
          </label>
        )}
        {visibility.showsFoilGlintCheck && glintField.value && uncalibratedSorterNames.length > 0 && (
          <Callout variant="warning">
            {t("foilDetection.glintNotCalibrated", {
              sorters: new Intl.ListFormat(i18n.language).format(uncalibratedSorterNames),
            })}
          </Callout>
        )}
      </div>
    </SettingsSection>
  );
}

export function CorrectionAutoCloseSettingSection({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation("settings");
  const disabled = draft.isLoading || draft.isSaving;
  const correctionBinPrompt = useWatch({ control: draft.control, name: "correctionBinPrompt" });
  return (
    <SettingsSection
      heading={t("correctionAutoClose.heading")}
      description={t("correctionAutoClose.description")}
    >
      <div className="flex flex-col gap-3 md:gap-2">
        <label className="flex items-center justify-between gap-3">
          <span className="flex flex-col gap-0.5">
            <span className="text-sm">{t("correctionAutoClose.promptToggleLabel")}</span>
            <span className="text-xs text-foreground/70">
              {t("correctionAutoClose.promptToggleDescription")}
            </span>
          </span>
          <Controller
            control={draft.control}
            name="correctionBinPrompt"
            render={({ field }) => (
              <Switch
                aria-label={t("correctionAutoClose.promptToggleLabel")}
                checked={field.value}
                disabled={disabled}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </label>
        {correctionBinPrompt && (
          <Controller
            control={draft.control}
            name="correctionAutoCloseSeconds"
            render={({ field }) => (
              <CorrectionAutoCloseSetting value={field.value} disabled={disabled} onChange={field.onChange} />
            )}
          />
        )}
      </div>
    </SettingsSection>
  );
}

export function SecondAttemptSettingSection({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation("settings");
  const disabled = draft.isLoading || draft.isSaving;
  return (
    <SettingsSection heading={t("secondAttempt.heading")} description={t("secondAttempt.description")}>
      {SECOND_ATTEMPT_SETTING_FIELDS.map(({ name, labelKey }) => (
        <label key={name} className="flex items-center justify-between gap-3">
          <span className="text-sm">{t(labelKey)}</span>
          <Controller
            control={draft.control}
            name={name}
            render={({ field }) => (
              <Switch
                aria-label={t(labelKey)}
                checked={field.value}
                disabled={disabled}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </label>
      ))}
    </SettingsSection>
  );
}

export function ControlCardsSettingSection() {
  const { t } = useTranslation("settings");
  return (
    <SettingsSection heading={t("controlCards.heading")} description={t("controlCards.description")}>
      <Button
        variant="outline"
        className="self-start"
        nativeButton={false}
        render={<Link to={CONTROL_CARDS_PATH} />}
      >
        <IconQrcode />
        {t("controlCards.action")}
      </Button>
    </SettingsSection>
  );
}
