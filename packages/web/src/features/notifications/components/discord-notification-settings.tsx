import { ManagersOnlyNote } from "@/components/managers-only-note";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNotificationSettings } from "../api/use-notification-settings";
import { NOTIFICATION_TEST_TYPES } from "@/lib/constants/notifications";
import { type DiscordSettingsDraftFormValues } from "@magic-vault/shared";

export function DiscordNotificationSettings() {
  const { t } = useTranslation("notifications");
  const { isLoading, isLinked, canManageOrgSettings, sendTest, isTesting, testingType } =
    useNotificationSettings();
  const { control, formState } = useFormContext<DiscordSettingsDraftFormValues>();
  const notifyOnScan = useWatch({ control, name: "discordNotifyOnScan" });
  const disabled = isLoading || formState.isSubmitting || !canManageOrgSettings;

  const canTest = isLinked && canManageOrgSettings && !isTesting && !isLoading;

  return (
    <div className="flex flex-col gap-3 md:gap-2">
      {!isLoading && !canManageOrgSettings && <ManagersOnlyNote />}
      <label className="flex items-center justify-between gap-3">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm">
            {t("discordNotifications.notifyToggleLabel")}
          </span>
          <span className="text-xs text-foreground/70">
            {t("discordNotifications.notifyToggleDescription")}
          </span>
        </span>
        <Controller
          control={control}
          name="discordNotifyOnScan"
          render={({ field }) => (
            <Switch
              aria-label={t("discordNotifications.notifyToggleLabel")}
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
            {t("discordNotifications.threadToggleLabel")}
          </span>
          <span className="text-xs text-foreground/70">
            {t("discordNotifications.threadToggleDescription")}
          </span>
        </span>
        <Controller
          control={control}
          name="discordScanUseThreads"
          render={({ field }) => (
            <Switch
              aria-label={t("discordNotifications.threadToggleLabel")}
              checked={field.value}
              disabled={disabled || !notifyOnScan}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-2 text-sm font-medium text-foreground/70 select-none">
          {isLinked
            ? t("discordNotifications.testHintReady")
            : t("discordNotifications.testHintNotLinked")}
        </p>
        <div className="flex flex-wrap gap-2">
          {NOTIFICATION_TEST_TYPES.map((type) => (
            <Button
              key={type}
              variant="outline"
              onClick={() => sendTest(type)}
              disabled={!canTest}
            >
              {isTesting && testingType === type
                ? t("discordNotifications.sending")
                : t(`discordNotifications.testTypes.${type}`)}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
