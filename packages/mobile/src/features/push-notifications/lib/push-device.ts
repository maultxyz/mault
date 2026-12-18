import {
  PUSH_NOTIFICATION_ANDROID_CHANNEL_ID,
  PUSH_NOTIFICATION_LOCALES,
  type PushNotificationKind,
  type PushNotificationLocale,
  type PushNotificationPlatform,
} from "@magic-vault/shared";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { loadPushDeviceSettings, registerPushDevice, unregisterPushDevice } from "@/features/push-notifications/api/push-devices";
import { PushTokenError } from "@/features/push-notifications/lib/push-token-error";
import { EAS_PROJECT_ID } from "@/lib/constants/config";
import { PUSH_DEVICE_STORAGE_KEY } from "@/lib/constants/push-notifications";
import i18n from "@/lib/i18n";
import type { PushPermissionState, StoredPushDevice } from "@/lib/interfaces/push-notifications";
import { readKvJson, writeKv, writeKvJson } from "@/lib/storage/kv";

export function readStoredPushDevice(userId: string): StoredPushDevice | null {
  const stored = readKvJson<StoredPushDevice | null>(PUSH_DEVICE_STORAGE_KEY, null);
  return stored?.userId === userId && typeof stored.token === "string" && Array.isArray(stored.kinds)
    ? stored
    : null;
}

function readAnyStoredPushDevice(): StoredPushDevice | null {
  const stored = readKvJson<StoredPushDevice | null>(PUSH_DEVICE_STORAGE_KEY, null);
  return stored && typeof stored.token === "string" ? stored : null;
}

function writeStoredPushDevice(device: StoredPushDevice | null): void {
  if (device) writeKvJson(PUSH_DEVICE_STORAGE_KEY, device);
  else writeKv(PUSH_DEVICE_STORAGE_KEY, null);
}

function toPermissionState(permission: Notifications.NotificationPermissionsStatus): PushPermissionState {
  if (permission.granted) return "granted";
  return permission.canAskAgain ? "undetermined" : "denied";
}

export async function readPushPermission(): Promise<PushPermissionState> {
  return toPermissionState(await Notifications.getPermissionsAsync());
}

export async function requestPushPermission(): Promise<PushPermissionState> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return toPermissionState(current);
  return toPermissionState(await Notifications.requestPermissionsAsync());
}

export async function ensurePushNotificationChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(PUSH_NOTIFICATION_ANDROID_CHANNEL_ID, {
    name: i18n.t("settings.pushNotifications.androidChannelName"),
    importance: Notifications.AndroidImportance.HIGH,
  });
}

let lastUsedDevicePushTokenData: unknown = null;

async function currentExpoPushToken(rolledDevicePushToken?: Notifications.DevicePushToken): Promise<string> {
  if (!EAS_PROJECT_ID) throw new PushTokenError("Push notifications need an EAS project id.");
  await ensurePushNotificationChannel();
  try {
    const devicePushToken = rolledDevicePushToken ?? (await Notifications.getDevicePushTokenAsync());
    lastUsedDevicePushTokenData = devicePushToken.data;
    const token = await Notifications.getExpoPushTokenAsync({ projectId: EAS_PROJECT_ID, devicePushToken });
    return token.data;
  } catch (error) {
    throw new PushTokenError(error instanceof Error ? error.message : String(error));
  }
}

function currentPlatform(): PushNotificationPlatform {
  return Platform.OS === "ios" ? "ios" : "android";
}

function currentLocale(): PushNotificationLocale {
  return PUSH_NOTIFICATION_LOCALES.find((locale) => locale === i18n.language) ?? "en";
}

export async function savePushNotificationKinds(
  userId: string,
  kinds: PushNotificationKind[],
  rolledDevicePushToken?: Notifications.DevicePushToken,
): Promise<PushNotificationKind[]> {
  const stored = readStoredPushDevice(userId);
  if (kinds.length === 0) {
    if (stored) await unregisterPushDevice(stored.token);
    writeStoredPushDevice(null);
    return [];
  }
  const token = await currentExpoPushToken(rolledDevicePushToken);
  const saved = await registerPushDevice({ token, platform: currentPlatform(), locale: currentLocale(), kinds });
  if (stored && stored.token !== token) await unregisterPushDevice(stored.token).catch(() => undefined);
  writeStoredPushDevice({ userId, token, kinds: saved.kinds });
  return saved.kinds;
}

export async function loadCurrentPushNotificationKinds(userId: string): Promise<PushNotificationKind[]> {
  const stored = readStoredPushDevice(userId);
  if (!stored) return [];
  const remote = await loadPushDeviceSettings(stored.token);
  writeStoredPushDevice(remote ? { ...stored, kinds: remote.kinds } : null);
  return remote?.kinds ?? [];
}

export async function refreshPushDeviceRegistration(
  userId: string,
  rolledDevicePushToken?: Notifications.DevicePushToken,
): Promise<void> {
  if (rolledDevicePushToken && rolledDevicePushToken.data === lastUsedDevicePushTokenData) return;
  const stored = readStoredPushDevice(userId);
  if (!stored || stored.kinds.length === 0) return;
  if ((await readPushPermission()) !== "granted") return;
  await savePushNotificationKinds(userId, stored.kinds, rolledDevicePushToken);
}

export async function forgetPushDevice(): Promise<void> {
  const stored = readAnyStoredPushDevice();
  writeStoredPushDevice(null);
  if (stored) await unregisterPushDevice(stored.token).catch(() => undefined);
}
