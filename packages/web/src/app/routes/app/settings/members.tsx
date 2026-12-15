import { SettingsGroupCard } from "@/components/settings-group-card";
import {
  SettingsSection,
  SettingsSections,
} from "@/components/settings-section";
import { LocalAuditLog } from "@/features/companies/components/local-audit-log";
import { LocalOrgInvites } from "@/features/companies/components/local-org-invites";
import { OrgSettings } from "@/features/companies/components/org-settings";
import { AUTH_PROVIDER } from "@/lib/constants/auth";
import { useTranslation } from "react-i18next";

export default function SettingsMembersPage() {
  const { t } = useTranslation("settings");

  if (AUTH_PROVIDER !== "local") {
    return (
      <SettingsSections>
        <SettingsSection heading={t("membersPage.heading")}>
          <OrgSettings part="members" />
        </SettingsSection>
      </SettingsSections>
    );
  }

  return (
    <SettingsGroupCard>
      <SettingsSection heading={t("invites.heading")}>
        <LocalOrgInvites />
      </SettingsSection>
      <SettingsSection heading={t("auditLog.heading")}>
        <LocalAuditLog />
      </SettingsSection>
    </SettingsGroupCard>
  );
}
