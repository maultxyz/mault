import { queryOptions } from "@tanstack/react-query";
import { neonAuthRequest } from "@/lib/auth/neon-backend";
import { requireSessionToken } from "@/lib/auth/require-session-token";
import { AUTH_PROVIDER } from "@/lib/constants/config";
import { EMAIL_VERIFICATION_OTP_TYPE } from "@/lib/constants/auth";
import type { NeonSessionWithVerification } from "@/lib/interfaces/auth";

export const emailVerificationQueryOptions = (userId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: ["email-verification", userId] as const,
    queryFn: async () => {
      const session = await neonAuthRequest<NeonSessionWithVerification | null>("/get-session", requireSessionToken());
      return { isVerified: session?.user?.emailVerified !== false };
    },
    enabled: isEnabled && !!userId && AUTH_PROVIDER !== "local",
    staleTime: Infinity,
  });

export async function sendEmailVerificationCode(email: string): Promise<void> {
  await neonAuthRequest("/email-otp/send-verification-otp", requireSessionToken(), { email, type: EMAIL_VERIFICATION_OTP_TYPE });
}

export async function verifyEmailWithCode(email: string, otp: string): Promise<void> {
  await neonAuthRequest("/email-otp/verify-email", requireSessionToken(), { email, otp });
}
