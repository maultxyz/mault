import { pushNotificationDataSchema } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { router, type Href } from "expo-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { billingQueryOptions } from "@/features/org/api/billing";
import { refreshPushDeviceRegistration } from "@/features/push-notifications/lib/push-device";
import { useSwitchOrg } from "@/hooks/use-org";
import { useSession } from "@/lib/auth/session";
import { PUSH_HANDLED_RESPONSE_STORAGE_KEY } from "@/lib/constants/push-notifications";
import { readKv, writeKv } from "@/lib/storage/kv";

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const parsed = pushNotificationDataSchema.safeParse(notification.request.content.data);
    const isShownAsToast = parsed.success && parsed.data.kind === "backgroundTasks";
    return {
      shouldShowBanner: !isShownAsToast,
      shouldShowList: !isShownAsToast,
      shouldPlaySound: !isShownAsToast,
      shouldSetBadge: false,
    };
  },
});

function refreshInBackground(userId: string, rolledDevicePushToken?: Notifications.DevicePushToken): void {
  void refreshPushDeviceRegistration(userId, rolledDevicePushToken).catch((error: unknown) =>
    console.warn("Refreshing the push notification device failed", error),
  );
}

export function usePushNotificationSync(): void {
  const { i18n } = useTranslation();
  const { user, organizations, activeOrgId } = useSession();
  const userId = user?.id ?? null;
  const billing = useQuery(billingQueryOptions(activeOrgId));
  const isEnabled = billing.data?.featureFlags?.pushNotifications === true;
  const switchOrg = useSwitchOrg();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!isEnabled || !userId) return;
    refreshInBackground(userId);
    const subscription = Notifications.addPushTokenListener((rolledDevicePushToken) =>
      refreshInBackground(userId, rolledDevicePushToken),
    );
    return () => subscription.remove();
  }, [isEnabled, userId, i18n.language]);

  useEffect(() => {
    if (!response) return;
    const responseId = response.notification.request.identifier;
    if (readKv(PUSH_HANDLED_RESPONSE_STORAGE_KEY) === responseId) return;
    writeKv(PUSH_HANDLED_RESPONSE_STORAGE_KEY, responseId);
    void Notifications.clearLastNotificationResponseAsync();
    const parsed = pushNotificationDataSchema.safeParse(response.notification.request.content.data);
    if (!parsed.success) return;
    const { orgId, path } = parsed.data;
    if (orgId && orgId !== activeOrgId) {
      if (!organizations.some((organization) => organization.id === orgId)) return;
      switchOrg(orgId);
    }
    router.push(path as Href);
  }, [response, activeOrgId, organizations, switchOrg]);
}
