import type {
  PUSH_NOTIFICATION_KINDS,
  PUSH_NOTIFICATION_LOCALES,
  PUSH_NOTIFICATION_PLATFORMS,
} from "../constants/push-notifications.constant";

export type PushNotificationKind = (typeof PUSH_NOTIFICATION_KINDS)[number];

export type PushNotificationPlatform = (typeof PUSH_NOTIFICATION_PLATFORMS)[number];

export type PushNotificationLocale = (typeof PUSH_NOTIFICATION_LOCALES)[number];

export interface PushDeviceRegistration {
  token: string;
  platform: PushNotificationPlatform;
  locale: PushNotificationLocale;
  kinds: PushNotificationKind[];
}

export interface PushDeviceSettings {
  kinds: PushNotificationKind[];
}

export interface PushNotificationData {
  kind: PushNotificationKind;
  orgId: string | null;
  path: string;
}

export interface PushNotificationSettingsFormValues {
  kinds: PushNotificationKind[];
}
