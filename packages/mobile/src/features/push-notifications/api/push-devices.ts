import type { PushDeviceRegistration, PushDeviceSettings, Result } from "@magic-vault/shared";
import { apiRequest, unwrap } from "@/lib/api/client";
import { PUSH_DEVICE_UNREGISTER_TIMEOUT_MS } from "@/lib/constants/push-notifications";

export function registerPushDevice(registration: PushDeviceRegistration): Promise<PushDeviceSettings> {
  return unwrap(
    apiRequest<Result<PushDeviceSettings>>("/api/me/push-devices", { method: "POST", body: registration }),
  );
}

export function loadPushDeviceSettings(token: string): Promise<PushDeviceSettings | null> {
  return unwrap(
    apiRequest<Result<PushDeviceSettings | null>>("/api/me/push-devices/current", {
      method: "POST",
      body: { token },
    }),
  );
}

export async function unregisterPushDevice(token: string): Promise<void> {
  await unwrap(
    apiRequest<Result<null>>("/api/me/push-devices/unregister", {
      method: "POST",
      body: { token },
      orgId: null,
      timeoutMs: PUSH_DEVICE_UNREGISTER_TIMEOUT_MS,
    }),
  );
}
