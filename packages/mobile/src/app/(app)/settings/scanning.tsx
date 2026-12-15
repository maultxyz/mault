import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CORRECTION_AUTO_CLOSE_SECONDS_OPTIONS, DEFAULT_CORRECTION_AUTO_CLOSE_SECONDS } from "@magic-vault/shared";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useOrgSettingsDraft } from "@/features/settings/api/use-org-settings-draft";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";

export default function ScanningSettingsScreen() {
  const { t } = useTranslation();
  const draft = useOrgSettingsDraft();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const isCorrectionConfirmationEnabled = billing.data?.featureFlags?.cardCorrectionConfirmation === true;
  const isSorterLedSettingShown =
    billing.data?.featureFlags?.sorterLeds === true && billing.data?.featureFlags?.sorterLedControls === true;
  const hasBusinessTools = useHasBusinessTools();
  const isFullResolutionScanPhotosSettingShown =
    billing.data?.featureFlags?.fullResolutionScanPhotos === true && hasBusinessTools;
  const isScanSecondAttemptSettingShown = billing.data?.featureFlags?.scanSecondAttempt === true;
  const disabled = draft.isLoading || draft.isSaving;
  const correctionBinPrompt = useWatch({ control: draft.control, name: "correctionBinPrompt" });
  const ocrEnabled = useWatch({ control: draft.control, name: "ocrEnabled" });
  const [secondsOpen, setSecondsOpen] = useState(false);

  return (
    <SettingsPage
      title={t("settings.sections.scanning.title")}
      isLoading={draft.isLoading}
      isLoadError={draft.isLoadError}
      isRetryingLoad={draft.isRetryingLoad}
      onRetryLoad={draft.retryLoad}
      onRefresh={draft.refresh}
      isDirty={draft.isDirty}
      isSaving={draft.isSaving}
      saveError={draft.saveError}
      onSave={draft.save}
      onDiscard={draft.discard}
    >
      <SettingsSection title={t("settings.sessionWrapped.heading")} description={t("settings.sessionWrapped.description")}>
        <Controller
          control={draft.control}
          name="sessionWrappedEnabled"
          render={({ field }) => (
            <SwitchRow title={t("settings.sessionWrapped.toggleLabel")} value={field.value} disabled={disabled} onValueChange={field.onChange} />
          )}
        />
      </SettingsSection>
      <SettingsSection title={t("settings.ocr.heading")} description={t("settings.ocr.description")}>
        <Controller
          control={draft.control}
          name="ocrEnabled"
          render={({ field }) => (
            <SwitchRow
              title={t("settings.ocr.toggleLabel")}
              value={field.value}
              disabled={disabled}
              onValueChange={field.onChange}
            />
          )}
        />
        <Controller
          control={draft.control}
          name="highAccuracyScans"
          render={({ field }) => (
            <SwitchRow
              title={t("settings.ocr.highAccuracyToggleLabel")}
              description={t("settings.ocr.highAccuracyDescription")}
              value={field.value}
              disabled={disabled || !ocrEnabled}
              onValueChange={field.onChange}
            />
          )}
        />
      </SettingsSection>
      <SettingsSection title={t("settings.foilDetection.heading")} description={t("settings.foilDetection.description")}>
        <Controller
          control={draft.control}
          name="foilStarDetectionEnabled"
          render={({ field }) => (
            <SwitchRow
              title={t("settings.foilDetection.starToggleLabel")}
              description={t("settings.foilDetection.starToggleDescription")}
              value={field.value}
              disabled={disabled}
              onValueChange={field.onChange}
            />
          )}
        />
      </SettingsSection>
      {isSorterLedSettingShown ? (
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
      ) : null}
      {isFullResolutionScanPhotosSettingShown ? (
        <SettingsSection
          title={t("settings.fullResolutionScanPhotos.heading")}
          description={t("settings.fullResolutionScanPhotos.description")}
        >
          <Controller
            control={draft.control}
            name="saveFullResolutionScanPhotos"
            render={({ field }) => (
              <SwitchRow
                title={t("settings.fullResolutionScanPhotos.toggleLabel")}
                value={field.value}
                disabled={disabled}
                onValueChange={field.onChange}
              />
            )}
          />
        </SettingsSection>
      ) : null}
      {isCorrectionConfirmationEnabled ? (
        <SettingsSection
          title={t("settings.correctionConfirmation.heading")}
          description={t("settings.correctionConfirmation.description")}
        >
          <Controller
            control={draft.control}
            name="confirmCardCorrections"
            render={({ field }) => (
              <SwitchRow
                title={t("settings.correctionConfirmation.toggleLabel")}
                value={field.value}
                disabled={disabled}
                onValueChange={field.onChange}
              />
            )}
          />
        </SettingsSection>
      ) : null}
      <SettingsSection title={t("settings.correctionAutoClose.heading")} description={t("settings.correctionAutoClose.description")}>
        <Controller
          control={draft.control}
          name="correctionBinPrompt"
          render={({ field }) => (
            <SwitchRow
              title={t("settings.correctionAutoClose.promptToggleLabel")}
              description={t("settings.correctionAutoClose.promptToggleDescription")}
              value={field.value}
              disabled={disabled}
              onValueChange={field.onChange}
            />
          )}
        />
        {correctionBinPrompt ? (
          <Controller
            control={draft.control}
            name="correctionAutoCloseSeconds"
            render={({ field }) => (
              <View style={{ gap: SPACING.sm }}>
                <SwitchRow
                  title={t("settings.correctionAutoClose.toggleLabel")}
                  value={field.value != null}
                  disabled={disabled}
                  onValueChange={(next) => field.onChange(next ? DEFAULT_CORRECTION_AUTO_CLOSE_SECONDS : null)}
                />
                {field.value != null ? (
                  <SelectField
                    label={t("settings.correctionAutoClose.secondsLabel")}
                    value={t("settings.correctionAutoClose.seconds", { count: field.value })}
                    placeholder={t("settings.correctionAutoClose.secondsLabel")}
                    disabled={disabled}
                    onPress={() => setSecondsOpen(true)}
                  />
                ) : null}
                <OptionSheet
                  visible={secondsOpen}
                  title={t("settings.correctionAutoClose.secondsLabel")}
                  options={CORRECTION_AUTO_CLOSE_SECONDS_OPTIONS.map((seconds) => ({
                    value: String(seconds),
                    label: t("settings.correctionAutoClose.seconds", { count: seconds }),
                  }))}
                  selected={field.value != null ? [String(field.value)] : []}
                  onSelect={(value) => {
                    setSecondsOpen(false);
                    field.onChange(Number(value));
                  }}
                  onClose={() => setSecondsOpen(false)}
                />
              </View>
            )}
          />
        ) : null}
      </SettingsSection>
      {isScanSecondAttemptSettingShown ? (
        <SettingsSection
          title={t("settings.scanSecondAttempt.heading")}
          description={t("settings.scanSecondAttempt.description")}
        >
          <Controller
            control={draft.control}
            name="pauseOnUnidentifiedScans"
            render={({ field }) => (
              <SwitchRow
                title={t("settings.scanSecondAttempt.unidentifiedLabel")}
                description={t("settings.scanSecondAttempt.unidentifiedDescription")}
                value={field.value}
                disabled={disabled}
                onValueChange={field.onChange}
              />
            )}
          />
          <Controller
            control={draft.control}
            name="pauseOnAmbiguousScans"
            render={({ field }) => (
              <SwitchRow
                title={t("settings.scanSecondAttempt.ambiguousLabel")}
                description={t("settings.scanSecondAttempt.ambiguousDescription")}
                value={field.value}
                disabled={disabled}
                onValueChange={field.onChange}
              />
            )}
          />
        </SettingsSection>
      ) : null}
      <SettingsSection title={t("settings.deployPause.heading")} description={t("settings.deployPause.description")}>
        <Controller
          control={draft.control}
          name="pauseScanningOnDeploy"
          render={({ field }) => (
            <SwitchRow title={t("settings.deployPause.toggleLabel")} value={field.value} disabled={disabled} onValueChange={field.onChange} />
          )}
        />
      </SettingsSection>
    </SettingsPage>
  );
}
