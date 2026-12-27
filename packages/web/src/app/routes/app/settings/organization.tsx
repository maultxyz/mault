import { SettingsGroupCard } from "@/components/settings-group-card";
import { SaveBarGroup } from "@/components/save-bar-group";
import { SaveBar } from "@/components/save-bar";
import {
  SettingsSection,
  SettingsSections,
} from "@/components/settings-section";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import { LocalAuditLog } from "@/features/companies/components/local-audit-log";
import { LocalOrgInvites } from "@/features/companies/components/local-org-invites";
import { LocalOrgSettings } from "@/features/companies/components/local-org-settings";
import { OrgSettings } from "@/features/companies/components/org-settings";
import { OrgVisibilitySettingSections } from "@/features/companies/components/org-visibility-setting-sections";
import { ShopLogosSection } from "@/features/business/components/shop-logos-section";
import { ShopPhotoSection } from "@/features/business/components/shop-photo-section";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { BlockedGuestsSection } from "@/features/guest-moderation/components/blocked-guests-section";
import { OrgProfileDomainsSection } from "@/features/org-profile/components/org-profile-domains-section";
import { useTranslation } from "react-i18next";
import { AUTH_PROVIDER } from "@/lib/constants/auth";

function RegroupedOrganizationSettings() {
  const { t } = useTranslation("settings");
  const draft = useOrgSettingsDraft();

  return (
    <SaveBarGroup>
      <SettingsSections>
        <SettingsGroupCard>
          {AUTH_PROVIDER === "local" ? (
            <LocalOrgSettings />
          ) : (
            <SettingsSection heading={t("organizationName.heading")}>
              <OrgSettings part="name" />
            </SettingsSection>
          )}
          <OrgVisibilitySettingSections draft={draft} />
        </SettingsGroupCard>
        {AUTH_PROVIDER !== "local" && <OrgSettings part="dangerZone" />}
        <SaveBar show={draft.isDirty} isSaving={draft.isSaving} onSave={draft.save} onDiscard={draft.discard} />
        <UnsavedChangesGuard isDirty={draft.isDirty} onDiscard={draft.discard} />
      </SettingsSections>
    </SaveBarGroup>
  );
}

export default function SettingsOrganizationPage() {
  const { t } = useTranslation("settings");
  const isRegrouped = useFeatureFlag("settingsRegroup");

  if (isRegrouped) return <RegroupedOrganizationSettings />;

  if (AUTH_PROVIDER !== "local") {
    return (
      <SettingsSections>
        <SettingsSection heading={t("organizations.heading")}>
          <OrgSettings />
        </SettingsSection>
        <OrgProfileDomainsSection />
        <ShopPhotoSection />
        <ShopLogosSection />
        <BlockedGuestsSection />
      </SettingsSections>
    );
  }

  return (
    <SettingsSections>
      <SettingsSection heading={t("invites.heading")}>
        <LocalOrgInvites />
      </SettingsSection>
      <LocalOrgSettings />
      <OrgProfileDomainsSection />
      <ShopPhotoSection />
      <ShopLogosSection />
      <BlockedGuestsSection />
      <SettingsSection heading={t("auditLog.heading")}>
        <LocalAuditLog />
      </SettingsSection>
    </SettingsSections>
  );
}
