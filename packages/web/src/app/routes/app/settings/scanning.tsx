import { SaveBar } from "@/components/save-bar";
import { SettingsGroup } from "@/components/settings-group";
import { SettingsJumpList } from "@/components/settings-jump-list";
import { SettingsSections } from "@/components/settings-section";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import { useScanningSettingsVisibility } from "@/features/companies/api/use-scanning-settings-visibility";
import { OrgSettingSwitchSection } from "@/features/companies/components/org-setting-switch-section";
import {
  ControlCardsSettingSection,
  CorrectionAutoCloseSettingSection,
  FoilDetectionSettingSection,
  OcrSettingSection,
  SecondAttemptSettingSection,
} from "@/features/companies/components/scanning-setting-sections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { ScanTimingSetting } from "@/features/scanner/components/scan-timing-setting";
import { SCANNING_SETTINGS_GROUP_IDS } from "@/lib/constants/settings";
import { useTranslation } from "react-i18next";

export default function SettingsScanningPage() {
  const { t } = useTranslation("settings");
  const draft = useOrgSettingsDraft();
  const visibility = useScanningSettingsVisibility();
  const isRegrouped = useFeatureFlag("settingsRegroup");

  const sessionWrapped = (
    <OrgSettingSwitchSection
      draft={draft}
      name="sessionWrappedEnabled"
      heading={t("sessionWrapped.heading")}
      description={t("sessionWrapped.description")}
      toggleLabel={t("sessionWrapped.toggleLabel")}
    />
  );
  const sorterLeds = visibility.showsSorterLeds && (
    <OrgSettingSwitchSection
      draft={draft}
      name="scanLedsEnabled"
      heading={t("sorterLeds.heading")}
      description={t("sorterLeds.description")}
      toggleLabel={t("sorterLeds.toggleLabel")}
    />
  );
  const fullResolutionPhotos = visibility.showsFullResolutionPhotos && (
    <OrgSettingSwitchSection
      draft={draft}
      name="saveFullResolutionScanPhotos"
      heading={t("fullResolutionScanPhotos.heading")}
      description={t("fullResolutionScanPhotos.description")}
      toggleLabel={t("fullResolutionScanPhotos.toggleLabel")}
    />
  );
  const correctionConfirmation = visibility.showsCorrectionConfirmation && (
    <OrgSettingSwitchSection
      draft={draft}
      name="confirmCardCorrections"
      heading={t("correctionConfirmation.heading")}
      description={t("correctionConfirmation.description")}
      toggleLabel={t("correctionConfirmation.toggleLabel")}
    />
  );
  const deployPause = (
    <OrgSettingSwitchSection
      draft={draft}
      name="pauseScanningOnDeploy"
      heading={t("deployPause.heading")}
      description={t("deployPause.description")}
      toggleLabel={t("deployPause.toggleLabel")}
    />
  );
  const secondAttempt = visibility.showsSecondAttempt && <SecondAttemptSettingSection draft={draft} />;
  const saveBar = (
    <>
      <SaveBar show={draft.isDirty} isSaving={draft.isSaving} onSave={draft.save} onDiscard={draft.discard} />
      <UnsavedChangesGuard isDirty={draft.isDirty} onDiscard={draft.discard} />
    </>
  );

  if (!isRegrouped) {
    return (
      <SettingsSections>
        {visibility.showsTiming && <ScanTimingSetting />}
        {sessionWrapped}
        <OcrSettingSection draft={draft} />
        <FoilDetectionSettingSection draft={draft} />
        {sorterLeds}
        {fullResolutionPhotos}
        {correctionConfirmation}
        <CorrectionAutoCloseSettingSection draft={draft} />
        {visibility.showsControlCards && <ControlCardsSettingSection />}
        {secondAttempt}
        {deployPause}
        {saveBar}
      </SettingsSections>
    );
  }

  const groups = [
    { id: SCANNING_SETTINGS_GROUP_IDS.recognition, label: t("settingsGroups.recognition"), isShown: true },
    {
      id: SCANNING_SETTINGS_GROUP_IDS.photos,
      label: t("settingsGroups.photos"),
      isShown: visibility.showsFullResolutionPhotos,
    },
    { id: SCANNING_SETTINGS_GROUP_IDS.foil, label: t("settingsGroups.foil"), isShown: true },
    { id: SCANNING_SETTINGS_GROUP_IDS.corrections, label: t("settingsGroups.corrections"), isShown: true },
    { id: SCANNING_SETTINGS_GROUP_IDS.sessions, label: t("settingsGroups.sessions"), isShown: true },
  ].filter((group) => group.isShown);

  return (
    <SettingsSections>
      <SettingsJumpList items={groups} />
      <SettingsGroup id={SCANNING_SETTINGS_GROUP_IDS.recognition} heading={t("settingsGroups.recognition")}>
        <OcrSettingSection draft={draft} />
        {secondAttempt}
      </SettingsGroup>
      {visibility.showsFullResolutionPhotos && (
        <SettingsGroup id={SCANNING_SETTINGS_GROUP_IDS.photos} heading={t("settingsGroups.photos")}>
          {fullResolutionPhotos}
        </SettingsGroup>
      )}
      <SettingsGroup id={SCANNING_SETTINGS_GROUP_IDS.foil} heading={t("settingsGroups.foil")}>
        <FoilDetectionSettingSection draft={draft} />
      </SettingsGroup>
      <SettingsGroup id={SCANNING_SETTINGS_GROUP_IDS.corrections} heading={t("settingsGroups.corrections")}>
        {correctionConfirmation}
        <CorrectionAutoCloseSettingSection draft={draft} />
      </SettingsGroup>
      <SettingsGroup id={SCANNING_SETTINGS_GROUP_IDS.sessions} heading={t("settingsGroups.sessions")}>
        {sessionWrapped}
        {visibility.showsTiming && <ScanTimingSetting />}
      </SettingsGroup>
      {saveBar}
    </SettingsSections>
  );
}
