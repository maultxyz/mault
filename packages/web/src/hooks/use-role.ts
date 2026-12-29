import { useImpersonation } from "@/hooks/use-impersonation";
import { useAuthSession } from "@/lib/auth";
import {
  PLATFORM_ADMIN_ROLE,
  PLATFORM_MODERATOR_ROLE,
} from "@magic-vault/shared";

export function useRole() {
  const { data, isPending: isSessionPending } = useAuthSession();
  const { isImpersonating, impersonatedUser } = useImpersonation();
  const role =
    (isImpersonating ? impersonatedUser?.role : data?.user?.role) ?? null;
  const isPending = !isImpersonating && isSessionPending;
  const isAdmin = role === PLATFORM_ADMIN_ROLE;
  const isModerator = role === PLATFORM_MODERATOR_ROLE;

  return {
    role,
    isPending,
    isAdmin,
    isModerator,
    isStaff: isAdmin || isModerator,
    hasRole: (...roles: string[]) => role !== null && roles.includes(role),
  };
}
