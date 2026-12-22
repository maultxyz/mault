import {
  PUSH_NOTIFICATION_KIND_RELEASE_FLAGS,
  PUSH_NOTIFICATION_KINDS,
} from "./constants/push-notifications.constant";
import type { ResolvedFeatureFlags } from "./interfaces/feature-flags.interface";
import type { PushNotificationKind } from "./interfaces/push-notifications.interface";

export function releasedPushNotificationKinds(
  featureFlags: Partial<ResolvedFeatureFlags> | null | undefined,
): PushNotificationKind[] {
  return PUSH_NOTIFICATION_KINDS.filter((kind) => {
    const releaseFlag = PUSH_NOTIFICATION_KIND_RELEASE_FLAGS[kind];
    return !releaseFlag || featureFlags?.[releaseFlag] === true;
  });
}
