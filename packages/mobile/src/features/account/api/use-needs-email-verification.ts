import { useQuery } from "@tanstack/react-query";
import { emailVerificationQueryOptions } from "@/features/account/api/email-verification";
import { useMobileAccountToolsEnabled } from "@/features/org/api/use-mobile-account-tools-enabled";
import { useSession } from "@/lib/auth/session";

export function useNeedsEmailVerification(): boolean {
  const { user } = useSession();
  const isEnabled = useMobileAccountToolsEnabled();
  const verification = useQuery(emailVerificationQueryOptions(user?.id ?? null, isEnabled));
  return isEnabled && verification.data?.isVerified === false;
}
