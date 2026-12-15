import { OrgSettingSwitchSection } from "@/features/companies/components/org-setting-switch-section";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { OrgSettingsDraftSectionProps } from "@/lib/interfaces/settings";
import { useTranslation } from "react-i18next";

export function OrgVisibilitySettingSections({ draft }: OrgSettingsDraftSectionProps) {
  const { t } = useTranslation("settings");
  const isScanImageWatermarkSettingEnabled = useFeatureFlag("scanImageWatermarkSetting");

  return (
    <>
      <OrgSettingSwitchSection
        draft={draft}
        name="leaderboardOptIn"
        heading={t("leaderboard.heading")}
        description={t("leaderboard.description")}
        toggleLabel={t("leaderboard.toggleLabel")}
        isManagersOnly
      />
      {isScanImageWatermarkSettingEnabled && (
        <OrgSettingSwitchSection
          draft={draft}
          name="watermarkScanImageDownloads"
          heading={t("scanImageWatermark.heading")}
          description={t("scanImageWatermark.description")}
          toggleLabel={t("scanImageWatermark.toggleLabel")}
          isManagersOnly
        />
      )}
    </>
  );
}
