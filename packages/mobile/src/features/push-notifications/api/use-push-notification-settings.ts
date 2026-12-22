import { zodResolver } from "@hookform/resolvers/zod";
import {
  PUSH_NOTIFICATION_KINDS,
  pushNotificationSettingsFormSchema,
  releasedPushNotificationKinds,
  type PushNotificationKind,
  type PushNotificationSettingsFormValues,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppState } from "react-native";
import { billingQueryOptions } from "@/features/org/api/billing";
import { pushNotificationSaveErrorMessage } from "@/features/push-notifications/lib/push-notification-save-error";
import {
  loadCurrentPushNotificationKinds,
  readPushPermission,
  readStoredPushDevice,
  requestPushPermission,
  savePushNotificationKinds,
} from "@/features/push-notifications/lib/push-device";
import { useSession } from "@/lib/auth/session";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { PUSH_DEVICE_QUERY_KEY } from "@/lib/constants/push-notifications";
import type {
  PushNotificationSettingsDraft,
  PushPermissionState,
} from "@/lib/interfaces/push-notifications";

export function usePushNotificationSettingsDraft(): PushNotificationSettingsDraft {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user, activeOrgId } = useSession();
  const userId = user?.id ?? "";
  const billing = useQuery(billingQueryOptions(activeOrgId));
  const isAvailable = billing.data?.featureFlags?.pushNotifications === true && userId !== "";
  const featureFlags = billing.data?.featureFlags;
  const availableKinds = useMemo(() => releasedPushNotificationKinds(featureFlags), [featureFlags]);
  const queryKey = [PUSH_DEVICE_QUERY_KEY, userId] as const;
  const current = useQuery({
    queryKey,
    queryFn: () => loadCurrentPushNotificationKinds(userId),
    enabled: isAvailable,
    placeholderData: () => readStoredPushDevice(userId)?.kinds ?? [],
  });
  const values = useMemo<PushNotificationSettingsFormValues>(() => ({ kinds: current.data ?? [] }), [current.data]);
  const form = useForm<PushNotificationSettingsFormValues>({
    resolver: zodResolver(pushNotificationSettingsFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const [permission, setPermission] = useState<PushPermissionState | null>(null);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAvailable) return;
    const refreshPermission = () =>
      void readPushPermission()
        .then(setPermission)
        .catch(() => setPermission(null));
    refreshPermission();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshPermission();
    });
    return () => subscription.remove();
  }, [isAvailable]);

  const setKindEnabled = async (kind: PushNotificationKind, isEnabled: boolean) => {
    if (isEnabled) {
      setIsRequestingPermission(true);
      try {
        const state = await requestPushPermission();
        setPermission(state);
        if (state !== "granted") return;
      } catch {
        setPermission(null);
        return;
      } finally {
        setIsRequestingPermission(false);
      }
    }
    const selected = form.getValues("kinds");
    form.setValue(
      "kinds",
      PUSH_NOTIFICATION_KINDS.filter((candidate) =>
        candidate === kind ? isEnabled : selected.includes(candidate),
      ),
      { shouldDirty: true },
    );
  };

  const save = async (): Promise<boolean> => {
    if (!form.formState.isDirty) return true;
    setIsSaving(true);
    setSaveErrorMessage(null);
    try {
      const saved = await savePushNotificationKinds(userId, form.getValues("kinds"));
      queryClient.setQueryData(queryKey, saved);
      form.reset({ kinds: saved });
      return true;
    } catch (error) {
      console.warn("Saving push notification settings failed", error);
      setSaveErrorMessage(pushNotificationSaveErrorMessage(error, t));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isAvailable,
    availableKinds,
    form,
    permission,
    isRequestingPermission,
    isDirty: isAvailable && form.formState.isDirty,
    isSaving,
    saveErrorMessage,
    setKindEnabled,
    save,
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
