import type { PushNotificationKind } from "@magic-vault/shared";
import type {
  PushDeviceRecipient,
  PushRecipientCheck,
} from "../interfaces/push-notifications";

export async function selectPushRecipients(
  devices: readonly PushDeviceRecipient[],
  kind: PushNotificationKind,
  mayReceive: PushRecipientCheck,
): Promise<PushDeviceRecipient[]> {
  const wanted = devices.filter((device) => device.kinds.includes(kind));
  const userIds = [...new Set(wanted.map((device) => device.userId))];
  const allowed = new Set<string>();
  for (const userId of userIds) {
    if (await mayReceive(userId)) allowed.add(userId);
  }
  return wanted.filter((device) => allowed.has(device.userId));
}
