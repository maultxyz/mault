import { SaveBarGroup } from "@/components/save-bar-group";
import { SettingsGroup } from "@/components/settings-group";
import { SettingsGroups } from "@/components/settings-groups";
import { ShopLogosSection } from "@/features/business/components/shop-logos-section";
import { ShopPhotoSection } from "@/features/business/components/shop-photo-section";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { BlockedGuestsSection } from "@/features/guest-moderation/components/blocked-guests-section";
import { LookingForSettings } from "@/features/looking-for-list/components/looking-for-settings";
import { OrgEventsSettings } from "@/features/org-events/components/org-events-settings";
import { OrgProfileDomainsSection } from "@/features/org-profile/components/org-profile-domains-section";
import { OrgProfileSettings } from "@/features/org-profile/components/org-profile-settings";
import { PUBLIC_PAGE_SETTINGS_GROUP_IDS } from "@/lib/constants/settings";
import { useTranslation } from "react-i18next";

export default function SettingsPublicPage() {
  const { t } = useTranslation("settings");
  const isLookingForListEnabled = useFeatureFlag("lookingForList");
  const isGuestModerationEnabled = useFeatureFlag("guestModeration");

  const isPublicEventsEnabled = useFeatureFlag("publicEvents");

  const groups = [
    { id: PUBLIC_PAGE_SETTINGS_GROUP_IDS.profile, label: t("settingsGroups.profile"), isShown: true },
    {
      id: PUBLIC_PAGE_SETTINGS_GROUP_IDS.events,
      label: t("settingsGroups.events"),
      isShown: isPublicEventsEnabled,
    },
    {
      id: PUBLIC_PAGE_SETTINGS_GROUP_IDS.lookingFor,
      label: t("settingsGroups.lookingFor"),
      isShown: isLookingForListEnabled,
    },
    { id: PUBLIC_PAGE_SETTINGS_GROUP_IDS.domains, label: t("settingsGroups.domains"), isShown: true },
    {
      id: PUBLIC_PAGE_SETTINGS_GROUP_IDS.guests,
      label: t("settingsGroups.guests"),
      isShown: isGuestModerationEnabled,
    },
  ].filter((group) => group.isShown);

  return (
    <SaveBarGroup>
      <SettingsGroups items={groups}>
        <SettingsGroup id={PUBLIC_PAGE_SETTINGS_GROUP_IDS.profile} heading={t("settingsGroups.profile")}>
          <OrgProfileSettings />
        </SettingsGroup>
        {isPublicEventsEnabled && (
          <SettingsGroup id={PUBLIC_PAGE_SETTINGS_GROUP_IDS.events} heading={t("settingsGroups.events")}>
            <OrgEventsSettings />
          </SettingsGroup>
        )}
        {isLookingForListEnabled && (
          <SettingsGroup id={PUBLIC_PAGE_SETTINGS_GROUP_IDS.lookingFor} heading={t("settingsGroups.lookingFor")}>
            <LookingForSettings />
          </SettingsGroup>
        )}
        <SettingsGroup id={PUBLIC_PAGE_SETTINGS_GROUP_IDS.domains} heading={t("settingsGroups.domains")}>
          <OrgProfileDomainsSection />
          <ShopPhotoSection />
          <ShopLogosSection />
        </SettingsGroup>
        {isGuestModerationEnabled && (
          <SettingsGroup id={PUBLIC_PAGE_SETTINGS_GROUP_IDS.guests} heading={t("settingsGroups.guests")}>
            <BlockedGuestsSection />
          </SettingsGroup>
        )}
      </SettingsGroups>
    </SaveBarGroup>
  );
}
