import type { AccountDeletionOrganization, AccountDeletionPlan } from "./interfaces/auth.interface";

export function organizationsBlockingAccountDeletion(plan: AccountDeletionPlan): AccountDeletionOrganization[] {
  return plan.organizations.filter(
    (organization) => organization.isDeletedWithAccount && organization.hasActiveSubscription,
  );
}

export function organizationsDeletedWithAccount(plan: AccountDeletionPlan): AccountDeletionOrganization[] {
  return plan.organizations.filter((organization) => organization.isDeletedWithAccount);
}
