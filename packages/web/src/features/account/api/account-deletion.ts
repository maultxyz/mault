import type { AccountDeletionPlan, AccountDeletionRequest, Result } from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";
import { AccountDeletionSignInError } from "@/features/account/lib/account-deletion-sign-in-error";
import { apiDelete, apiGet } from "@/lib/api/client";
import { neon } from "@/lib/auth/client";

export const accountDeletionPlanQueryOptions = () =>
  queryOptions({
    queryKey: ["me", "account-deletion-plan"] as const,
    queryFn: async () => {
      const result = await apiGet<Result<AccountDeletionPlan | null>>("/api/me/account-deletion");
      if (!result.success) throw new Error(result.message);
      return result.data ?? null;
    },
    staleTime: 0,
  });

export const authSessionCreatedAtQueryOptions = () =>
  queryOptions({
    queryKey: ["me", "auth-session-created-at"] as const,
    queryFn: async () => {
      const { data, error } = await neon.auth.getSession();
      if (error) throw new Error(error.message);
      if (!data?.session) throw new Error("Not signed in.");
      return new Date(data.session.createdAt).toISOString();
    },
    staleTime: 0,
  });

async function unwrapDeletion(request: Promise<Result<null>>): Promise<void> {
  const result = await request;
  if (!result.success) throw new Error(result.message);
}

async function confirmPassword(email: string, password: string): Promise<void> {
  const { error } = await neon.auth.signIn.email({ email, password });
  if (error) throw new AccountDeletionSignInError(error.code ?? null, error.message ?? "");
}

export async function deleteAccount({ plan, email, password }: AccountDeletionRequest): Promise<void> {
  if (password) await confirmPassword(email, password);
  for (const organization of plan.organizations) {
    if (organization.isDeletedWithAccount) {
      await unwrapDeletion(
        apiDelete<Result<null>>(`/api/me/account/organizations/${encodeURIComponent(organization.id)}/data`),
      );
      const { error } = await neon.auth.organization.delete({ organizationId: organization.id });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await neon.auth.organization.leave({ organizationId: organization.id });
      if (error) throw new Error(error.message);
    }
  }
  await unwrapDeletion(apiDelete<Result<null>>("/api/me/account"));
}
