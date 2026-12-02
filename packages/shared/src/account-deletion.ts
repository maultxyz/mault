import {
  ACCOUNT_DELETION_FRESH_SESSION_MAX_AGE_MS,
  NEON_AUTH_INVALID_PASSWORD_ERROR_CODE,
  NEON_AUTH_SESSION_EXPIRED_ERROR_CODE,
  NEON_PASSWORD_SIGN_IN_PROVIDER_ID,
} from "./constants/auth.constant";
import type {
  AccountDeletionFailureReason,
  AccountDeletionOrganization,
  AccountDeletionPlan,
  AccountDeletionReauthentication,
  LinkedSignInAccount,
} from "./interfaces/auth.interface";

export function organizationsWithSubscriptionCancelledByAccountDeletion(plan: AccountDeletionPlan): AccountDeletionOrganization[] {
  return plan.organizations.filter(
    (organization) => organization.isDeletedWithAccount && organization.hasActiveSubscription,
  );
}

export function organizationsDeletedWithAccount(plan: AccountDeletionPlan): AccountDeletionOrganization[] {
  return plan.organizations.filter((organization) => organization.isDeletedWithAccount);
}

export function accountDeletionReauthentication(
  linkedSignInAccounts: readonly Pick<LinkedSignInAccount, "providerId">[],
  sessionCreatedAt: string | Date,
  now: number = Date.now(),
): AccountDeletionReauthentication {
  if (linkedSignInAccounts.some((account) => account.providerId === NEON_PASSWORD_SIGN_IN_PROVIDER_ID)) {
    return "password";
  }
  return now - new Date(sessionCreatedAt).getTime() < ACCOUNT_DELETION_FRESH_SESSION_MAX_AGE_MS
    ? "freshSession"
    : "signInAgain";
}

export function accountDeletionFailureReason(errorCode: string | null | undefined): AccountDeletionFailureReason {
  if (errorCode === NEON_AUTH_INVALID_PASSWORD_ERROR_CODE) return "invalidPassword";
  if (errorCode === NEON_AUTH_SESSION_EXPIRED_ERROR_CODE) return "signInAgain";
  return "failed";
}
