import type { StaffPasswordErrorCode } from "@magic-vault/shared";
import type { Context } from "hono";
import { authProvider } from "../auth";
import { getUserContact, type AppEnv } from "../middleware/auth";
import { proxiedClientAddress } from "./client-address";
import {
  STAFF_PASSWORD_INVALID_MESSAGE,
  STAFF_PASSWORD_RATE_LIMIT_MAX_ENTRIES,
  STAFF_PASSWORD_RATE_LIMIT_REQUESTS,
  STAFF_PASSWORD_RATE_LIMIT_WINDOW_MS,
  STAFF_PASSWORD_TOO_MANY_ATTEMPTS_MESSAGE,
} from "./constants/auth";
import type { StaffPasswordRefusal } from "./interfaces/auth";
import { createRateLimiter } from "./public-api/rate-limit";

const consumePasswordAttempt = createRateLimiter({
  requests: STAFF_PASSWORD_RATE_LIMIT_REQUESTS,
  windowMs: STAFF_PASSWORD_RATE_LIMIT_WINDOW_MS,
  maxEntries: STAFF_PASSWORD_RATE_LIMIT_MAX_ENTRIES,
});

function refusal(errorCode: StaffPasswordErrorCode, message: string): StaffPasswordRefusal {
  return { success: false, errorCode, message };
}

export async function staffPasswordRefusal(
  c: Context<AppEnv>,
  password: string | undefined,
): Promise<StaffPasswordRefusal | null> {
  const userId = c.get("userId");
  if (!consumePasswordAttempt(userId).allowed) {
    return refusal("tooManyAttempts", STAFF_PASSWORD_TOO_MANY_ATTEMPTS_MESSAGE);
  }
  const { email } = await getUserContact(userId);
  const isVerified =
    !!password &&
    !!email &&
    (await authProvider.isCurrentPassword({
      userId,
      email,
      password,
      clientAddress: proxiedClientAddress(c),
    }));
  return isVerified ? null : refusal("invalidPassword", STAFF_PASSWORD_INVALID_MESSAGE);
}
