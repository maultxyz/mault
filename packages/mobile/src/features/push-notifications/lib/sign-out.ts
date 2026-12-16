import { forgetPushDevice } from "@/features/push-notifications/lib/push-device";
import { signOut } from "@/lib/auth/session";

export async function signOutAndForgetPushDevice(): Promise<void> {
  await forgetPushDevice();
  await signOut();
}
