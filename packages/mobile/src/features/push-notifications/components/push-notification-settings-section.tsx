import { PUSH_NOTIFICATION_KINDS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Linking } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { SwitchRow } from "@/components/ui/switch-row";
import { SettingsSection } from "@/features/settings/components/settings-section";
import type { PushNotificationSettingsSectionProps } from "@/lib/interfaces/push-notifications";

export function PushNotificationSettingsSection({ draft }: PushNotificationSettingsSectionProps) {
  const { t } = useTranslation();
  const kinds = draft.form.watch("kinds");
  if (!draft.isAvailable) return null;
  const isPermissionDenied = draft.permission === "denied";

  return (
    <SettingsSection
      title={t("settings.pushNotifications.heading")}
      description={t("settings.pushNotifications.description")}
    >
      {isPermissionDenied ? (
        <Callout
          tone="warning"
          title={t("settings.pushNotifications.permissionDenied.title")}
          description={t("settings.pushNotifications.permissionDenied.description")}
          action={
            <Button
              size="sm"
              variant="secondary"
              label={t("common.openSettings")}
              onPress={() => void Linking.openSettings()}
            />
          }
        />
      ) : null}
      {PUSH_NOTIFICATION_KINDS.map((kind) => (
        <SwitchRow
          key={kind}
          title={t(`settings.pushNotifications.kinds.${kind}.title`)}
          description={t(`settings.pushNotifications.kinds.${kind}.description`)}
          value={kinds.includes(kind)}
          disabled={draft.isRequestingPermission || draft.isSaving}
          onValueChange={(isEnabled) => void draft.setKindEnabled(kind, isEnabled)}
        />
      ))}
    </SettingsSection>
  );
}
