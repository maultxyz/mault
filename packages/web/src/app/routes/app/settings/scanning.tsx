import { ScanTimingSetting } from "@/features/scanner/components/scan-timing-setting";
import { SaveBar } from "@/components/save-bar";
import {
  SettingsSection,
  SettingsSections,
} from "@/components/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePiHost } from "@/hooks/use-pi-host";
import { CorrectionAutoCloseSetting } from "@/features/scanner/components/correction-auto-close-setting";
import { CONTROL_CARDS_PATH } from "@/lib/constants/control-cards";
import { SECOND_ATTEMPT_SETTING_FIELDS } from "@/lib/constants/settings";
import { IconQrcode } from "@tabler/icons-react";
import { Controller, useController, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export default function SettingsScanningPage() {
  const { t } = useTranslation("settings");
  const draft = useOrgSettingsDraft();
  const isMobile = useIsMobile();
  const piHost = usePiHost();
  const isCorrectionConfirmationEnabled = useFeatureFlag(
    "cardCorrectionConfirmation",
  );
  const isFoilLightingCheckEnabled = useFeatureFlag("foilLightingCheck");
  const isSorterLedsEnabled = useFeatureFlag("sorterLeds");
  const isSorterLedControlsEnabled = useFeatureFlag("sorterLedControls");
  const isFullResolutionScanPhotosEnabled = useFeatureFlag("fullResolutionScanPhotos");
  const isScanSecondAttemptEnabled = useFeatureFlag("scanSecondAttempt");
  const hasBusinessTools = useHasBusinessTools();
  const disabled = draft.isLoading || draft.isSaving;
  const ocrEnabled = useWatch({ control: draft.control, name: "ocrEnabled" });
  const correctionBinPrompt = useWatch({
    control: draft.control,
    name: "correctionBinPrompt",
  });
  const { field: nudgeField } = useController({
    control: draft.control,
    name: "foilDetectionEnabled",
  });
  const { field: lightingField } = useController({
    control: draft.control,
    name: "foilLightingCheckEnabled",
  });

  return (
    <SettingsSections>
      {(!isMobile || piHost) && <ScanTimingSetting />}
      <SettingsSection
        heading={t("sessionWrapped.heading")}
        description={t("sessionWrapped.description")}
      >
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm">{t("sessionWrapped.toggleLabel")}</span>
          <Controller
            control={draft.control}
            name="sessionWrappedEnabled"
            render={({ field }) => (
              <Switch
                aria-label={t("sessionWrapped.toggleLabel")}
                checked={field.value}
                disabled={disabled}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </label>
      </SettingsSection>
      <SettingsSection
        heading={t("ocr.heading")}
        description={t("ocr.description")}
      >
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
              <span className="text-sm">
                {t("ocr.highAccuracyToggleLabel")}
              </span>
              <span className="text-xs text-foreground/70">
                {t("ocr.highAccuracyDescription")}
              </span>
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
      <SettingsSection
        heading={t("foilDetection.heading")}
        badge={<Badge variant="outline">{t("foilDetection.badge")}</Badge>}
        description={t("foilDetection.description")}
      >
        <div className="flex flex-col gap-3 md:gap-2">
          <label className="flex items-center justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm">
                {t("foilDetection.starToggleLabel")}
              </span>
              <span className="text-xs text-foreground/70">
                {t("foilDetection.starToggleDescription")}
              </span>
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
          {(!isMobile || piHost) && (
            <label className="flex items-center justify-between gap-3">
              <span className="flex flex-col gap-0.5">
                <span className="text-sm">
                  {t("foilDetection.toggleLabel")}
                </span>
                <span className="text-xs text-foreground/70">
                  {t("foilDetection.nudgeToggleDescription")}
                </span>
              </span>
              <Switch
                aria-label={t("foilDetection.toggleLabel")}
                checked={nudgeField.value}
                disabled={disabled}
                onCheckedChange={(checked) => {
                  nudgeField.onChange(checked);
                  if (checked) lightingField.onChange(false);
                }}
              />
            </label>
          )}
          {isFoilLightingCheckEnabled && (!isMobile || piHost) && (
            <label className="flex items-center justify-between gap-3">
              <span className="flex flex-col gap-0.5">
                <span className="text-sm">
                  {t("foilDetection.lightingToggleLabel")}
                </span>
                <span className="text-xs text-foreground/70">
                  {t("foilDetection.lightingToggleDescription")}
                </span>
              </span>
              <Switch
                aria-label={t("foilDetection.lightingToggleLabel")}
                checked={lightingField.value}
                disabled={disabled}
                onCheckedChange={(checked) => {
                  lightingField.onChange(checked);
                  if (checked) nudgeField.onChange(false);
                }}
              />
            </label>
          )}
        </div>
      </SettingsSection>
      {isSorterLedsEnabled && isSorterLedControlsEnabled && (
        <SettingsSection
          heading={t("sorterLeds.heading")}
          description={t("sorterLeds.description")}
        >
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">{t("sorterLeds.toggleLabel")}</span>
            <Controller
              control={draft.control}
              name="scanLedsEnabled"
              render={({ field }) => (
                <Switch
                  aria-label={t("sorterLeds.toggleLabel")}
                  checked={field.value}
                  disabled={disabled}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </label>
        </SettingsSection>
      )}
      {isFullResolutionScanPhotosEnabled && hasBusinessTools && (
        <SettingsSection
          heading={t("fullResolutionScanPhotos.heading")}
          description={t("fullResolutionScanPhotos.description")}
        >
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">{t("fullResolutionScanPhotos.toggleLabel")}</span>
            <Controller
              control={draft.control}
              name="saveFullResolutionScanPhotos"
              render={({ field }) => (
                <Switch
                  aria-label={t("fullResolutionScanPhotos.toggleLabel")}
                  checked={field.value}
                  disabled={disabled}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </label>
        </SettingsSection>
      )}
      {isCorrectionConfirmationEnabled && (
        <SettingsSection
          heading={t("correctionConfirmation.heading")}
          description={t("correctionConfirmation.description")}
        >
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">
              {t("correctionConfirmation.toggleLabel")}
            </span>
            <Controller
              control={draft.control}
              name="confirmCardCorrections"
              render={({ field }) => (
                <Switch
                  aria-label={t("correctionConfirmation.toggleLabel")}
                  checked={field.value}
                  disabled={disabled}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </label>
        </SettingsSection>
      )}
      <SettingsSection
        heading={t("correctionAutoClose.heading")}
        description={t("correctionAutoClose.description")}
      >
        <div className="flex flex-col gap-3 md:gap-2">
          <label className="flex items-center justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm">
                {t("correctionAutoClose.promptToggleLabel")}
              </span>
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
                <CorrectionAutoCloseSetting
                  value={field.value}
                  disabled={disabled}
                  onChange={field.onChange}
                />
              )}
            />
          )}
        </div>
      </SettingsSection>
      {!isMobile && (
        <SettingsSection
          heading={t("controlCards.heading")}
          description={t("controlCards.description")}
        >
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
      )}
      {isScanSecondAttemptEnabled && (
        <SettingsSection
          heading={t("secondAttempt.heading")}
          description={t("secondAttempt.description")}
        >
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
      )}
      <SettingsSection
        heading={t("deployPause.heading")}
        description={t("deployPause.description")}
      >
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm">{t("deployPause.toggleLabel")}</span>
          <Controller
            control={draft.control}
            name="pauseScanningOnDeploy"
            render={({ field }) => (
              <Switch
                aria-label={t("deployPause.toggleLabel")}
                checked={field.value}
                disabled={disabled}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </label>
      </SettingsSection>
      <SaveBar
        show={draft.isDirty}
        isSaving={draft.isSaving}
        onSave={draft.save}
        onDiscard={draft.discard}
      />
      <UnsavedChangesGuard isDirty={draft.isDirty} onDiscard={draft.discard} />
    </SettingsSections>
  );
}
