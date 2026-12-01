import type { AccountDeletionOrganization, AccountDeletionPlan } from "./interfaces/auth.interface";

export function organizationsWithSubscriptionCancelledByAccountDeletion(plan: AccountDeletionPlan): AccountDeletionOrganization[] {
  return plan.organizations.filter(
    (organization) => organization.isDeletedWithAccount && organization.hasActiveSubscription,
  );
}

export function organizationsDeletedWithAccount(plan: AccountDeletionPlan): AccountDeletionOrganization[] {
  return plan.organizations.filter((organization) => organization.isDeletedWithAccount);
}
