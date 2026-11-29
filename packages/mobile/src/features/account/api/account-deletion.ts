import { queryOptions } from "@tanstack/react-query";
import type { AccountDeletionPlan, Result } from "@magic-vault/shared";
import { apiRequest, unwrap } from "@/lib/api/client";
import { neonAuthRequest } from "@/lib/auth/neon-backend";
import { getSessionToken } from "@/lib/auth/session";

function token(): string {
  const value = getSessionToken();
  if (!value) throw new Error("Not signed in.");
  return value;
}

export const accountDeletionPlanQueryOptions = () =>
  queryOptions({
    queryKey: ["account-deletion-plan"] as const,
    queryFn: () => unwrap(apiRequest<Result<AccountDeletionPlan | null>>("/api/me/account-deletion", { orgId: null })),
  });

export async function deleteAccount(plan: AccountDeletionPlan): Promise<void> {
  for (const organization of plan.organizations) {
    if (organization.isDeletedWithAccount) {
      await unwrap(
        apiRequest<Result<null>>(`/api/me/account/organizations/${encodeURIComponent(organization.id)}/data`, {
          method: "DELETE",
          orgId: null,
        }),
      );
      await neonAuthRequest("/organization/delete", token(), { organizationId: organization.id });
    } else {
      await neonAuthRequest("/organization/leave", token(), { organizationId: organization.id });
    }
  }
  await unwrap(apiRequest<Result<null>>("/api/me/account", { method: "DELETE", orgId: null }));
}
