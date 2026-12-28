import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ShopLogosSettings } from "@/features/business/components/shop-logos-settings";
import { ShopPhotoSettings } from "@/features/business/components/shop-photo-settings";
import { BlockedGuestsSettings } from "@/features/guest-moderation/components/blocked-guests-settings";
import { useLookingForListDraft } from "@/features/looking-for/api/use-looking-for-list-draft";
import { useLookingForListEnabled } from "@/features/looking-for/api/use-looking-for-list-enabled";
import { useLookingForPageEnabled } from "@/features/looking-for/api/use-looking-for-page-enabled";
import { LookingForSettingsSections } from "@/features/looking-for/components/looking-for-settings-sections";
import { usePublicEventsEnabled } from "@/features/org-events/api/use-public-events-enabled";
import { OrgEventsSettings } from "@/features/org-events/components/org-events-settings";
import { useOrgProfileDraft } from "@/features/org-profile/api/use-org-profile-draft";
import { billingQueryOptions } from "@/features/org/api/billing";
import { OrgProfileDomainsSection } from "@/features/org-profile/components/org-profile-domains-section";
import { OrgProfileSettingsSections } from "@/features/org-profile/components/org-profile-settings-sections";
import { SettingsGroupHeader } from "@/features/settings/components/settings-group-header";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { useActiveOrgId } from "@/hooks/use-org";
import { LOOKING_FOR_LIBRARY_ROUTE } from "@/lib/constants/looking-for";

export default function PublicPageSettingsScreen() {
  const { t } = useTranslation();
  const profile = useOrgProfileDraft();
  const lookingFor = useLookingForListDraft();
  const isLookingForListEnabled = useLookingForListEnabled();
  const isLookingForPageEnabled = useLookingForPageEnabled();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const isGuestModerationEnabled = billing.data?.featureFlags?.guestModeration === true;
  const isPublicEventsEnabled = usePublicEventsEnabled();
  const isProfileDirty = profile.canEdit && profile.isDirty;
  const isLookingForDirty = isLookingForListEnabled && lookingFor.canEdit && lookingFor.isDirty;
  const save = () => {
    if (isProfileDirty) profile.save();
    if (isLookingForDirty) lookingFor.save();
  };
  const discard = () => {
    profile.discard();
    if (isLookingForListEnabled) lookingFor.discard();
  };
  return (
    <SettingsPage
      title={t("settings.sections.publicPage.title")}
      isLoading={profile.isLoading}
      isLoadError={profile.isLoadError}
      isRetryingLoad={profile.isRetryingLoad}
      onRetryLoad={profile.retryLoad}
      onRefresh={async () => {
        await Promise.all([profile.refresh(), isLookingForListEnabled ? lookingFor.refresh() : null]);
      }}
      isDirty={profile.isDirty || (isLookingForListEnabled && lookingFor.isDirty)}
      isSaveBarVisible={isProfileDirty || isLookingForDirty}
      isSaving={profile.isSaving || lookingFor.isSaving}
      saveError={profile.saveError || lookingFor.saveError}
      onSave={save}
      onDiscard={discard}
    >
      <SettingsGroupHeader title={t("settings.settingsGroups.profile")} />
      <OrgProfileSettingsSections draft={profile} />
      {isPublicEventsEnabled ? (
        <>
          <SettingsGroupHeader title={t("settings.settingsGroups.events")} />
          <OrgEventsSettings
            canEdit={profile.canEdit}
            isProfilePublished={profile.savedProfile?.isPublished === true}
          />
        </>
      ) : null}
      {isLookingForListEnabled ? (
        <>
          <SettingsGroupHeader title={t("settings.settingsGroups.lookingFor")} />
          {isLookingForPageEnabled ? (
            <ListGroup>
              <ListRow
                icon="search"
                title={t("lookingFor.manage.open")}
                subtitle={t("lookingFor.description")}
                onPress={() => router.navigate(LOOKING_FOR_LIBRARY_ROUTE)}
              />
            </ListGroup>
          ) : (
            <LookingForSettingsSections draft={lookingFor} />
          )}
        </>
      ) : null}
      <SettingsGroupHeader title={t("settings.settingsGroups.domains")} />
      <OrgProfileDomainsSection />
      <ShopPhotoSettings />
      <ShopLogosSettings />
      {isGuestModerationEnabled ? <SettingsGroupHeader title={t("settings.settingsGroups.guests")} /> : null}
      <BlockedGuestsSettings />
    </SettingsPage>
  );
}
