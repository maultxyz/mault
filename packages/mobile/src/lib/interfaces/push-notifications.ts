import type {
  PushNotificationKind,
  PushNotificationSettingsFormValues,
} from "@magic-vault/shared";
import type { UseFormReturn } from "react-hook-form";

export type PushPermissionState = "granted" | "undetermined" | "denied";

export interface StoredPushDevice {
  userId: string;
  token: string;
  kinds: PushNotificationKind[];
}

export interface PushNotificationSettingsDraft {
  isAvailable: boolean;
  form: UseFormReturn<PushNotificationSettingsFormValues>;
  permission: PushPermissionState | null;
  isRequestingPermission: boolean;
  isDirty: boolean;
  isSaving: boolean;
  setKindEnabled: (kind: PushNotificationKind, isEnabled: boolean) => Promise<void>;
  save: () => Promise<boolean>;
  discard: () => void;
}

export interface PushNotificationSettingsSectionProps {
  draft: PushNotificationSettingsDraft;
}
