import { Callout } from "@/components/callout";
import { DeleteDialog } from "@/components/delete-dialog";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import {
  accountDeletionPlanQueryOptions,
  authSessionCreatedAtQueryOptions,
  deleteAccount,
} from "@/features/account/api/account-deletion";
import { linkedSignInAccountsQueryOptions } from "@/features/account/api/linked-sign-in-accounts";
import { useSignOut } from "@/features/account/api/use-sign-out";
import { AccountDeletionSignInError } from "@/features/account/lib/account-deletion-sign-in-error";
import { useAuthSession } from "@/lib/auth";
import { toast } from "@/lib/toast";
import {
  accountDeletionFailureReason,
  accountDeletionReauthentication,
  deleteAccountPasswordSchema,
  organizationsWithSubscriptionCancelledByAccountDeletion,
  type AccountDeletionOrganization,
  type DeleteAccountPasswordValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function DeleteAccountSection() {
  const { t } = useTranslation("account");
  const { data: session } = useAuthSession();
  const signOut = useSignOut();
  const [isConfirming, setIsConfirming] = useState(false);
  const plan = useQuery(accountDeletionPlanQueryOptions());
  const linkedSignInAccounts = useQuery(linkedSignInAccountsQueryOptions());
  const sessionCreatedAt = useQuery(authSessionCreatedAtQueryOptions());
  const reauthentication =
    linkedSignInAccounts.data && sessionCreatedAt.data
      ? accountDeletionReauthentication(linkedSignInAccounts.data, sessionCreatedAt.data)
      : null;
  const passwordForm = useForm<DeleteAccountPasswordValues>({
    resolver: zodResolver(deleteAccountPasswordSchema(reauthentication === "password")),
    defaultValues: { password: "" },
  });
  const remove = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => signOut().catch(() => window.location.replace("/")),
    onError: (error) => {
      const reason = accountDeletionFailureReason(
        error instanceof AccountDeletionSignInError ? error.code : null,
      );
      if (reason === "invalidPassword") {
        passwordForm.setError("password", { message: t("deleteAccount.invalidPassword") }, { shouldFocus: true });
      }
      toast.error(t(`deleteAccount.${reason}`));
      void plan.refetch();
      void sessionCreatedAt.refetch();
    },
  });

  const email = session?.user?.email ?? "";
  if (!plan.data || !email || !reauthentication) return null;
  const accountDeletionPlan = plan.data;
  const organizationsWithCancelledSubscription =
    organizationsWithSubscriptionCancelledByAccountDeletion(accountDeletionPlan);

  const organizationOutcome = (organization: AccountDeletionOrganization) => {
    if (!organization.isDeletedWithAccount) return t("deleteAccount.organizationLeft");
    return organization.otherMemberCount > 0
      ? t("deleteAccount.organizationDeletedWithMembers", { count: organization.otherMemberCount })
      : t("deleteAccount.organizationDeleted");
  };

  const organizationList =
    accountDeletionPlan.organizations.length > 0 ? (
      <div className="flex flex-col gap-1.5">
        <h3 className="text-sm font-medium">{t("deleteAccount.organizationsHeading")}</h3>
        <ul className="flex flex-col gap-1.5 text-sm">
          {accountDeletionPlan.organizations.map((organization) => (
            <li key={organization.id} className="flex flex-col">
              <span className="font-medium">{organization.name}</span>
              <span className="text-foreground/70">{organizationOutcome(organization)}</span>
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  return (
    <SettingsSection heading={t("deleteAccount.heading")} description={t("deleteAccount.description")}>
      <div className="flex flex-col items-start gap-3">
        {organizationList}
        {organizationsWithCancelledSubscription.length > 0 ? (
          <Callout variant="warning">
            {t("deleteAccount.subscriptionCancelled", {
              names: organizationsWithCancelledSubscription.map((organization) => organization.name).join(", "),
            })}
          </Callout>
        ) : null}
        {reauthentication === "signInAgain" ? (
          <>
            <Callout variant="info">{t("deleteAccount.signInAgain")}</Callout>
            <Button variant="outline" onClick={() => void signOut()}>
              {t("deleteAccount.signInAgainButton")}
            </Button>
          </>
        ) : (
          <form
            className="flex w-full max-w-sm flex-col items-start gap-3 md:gap-2"
            onSubmit={passwordForm.handleSubmit(() => setIsConfirming(true))}
          >
            {reauthentication === "password" ? (
              <Field className="w-full" data-invalid={!!passwordForm.formState.errors.password}>
                <FieldLabel htmlFor="deleteAccountPassword">{t("deleteAccount.passwordLabel")}</FieldLabel>
                <PasswordInput
                  id="deleteAccountPassword"
                  autoComplete="current-password"
                  {...passwordForm.register("password")}
                />
                <FieldError errors={[passwordForm.formState.errors.password]} />
              </Field>
            ) : null}
            <Button type="submit" variant="destructive" disabled={remove.isPending}>
              {t("deleteAccount.button")}
            </Button>
          </form>
        )}
      </div>
      <DeleteDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={t("deleteAccount.heading")}
        description={t("deleteAccount.dialogDescription")}
        confirm={{ type: "name", name: email }}
        confirmLabel={t("deleteAccount.confirm")}
        onConfirm={() =>
          remove.mutate({ plan: accountDeletionPlan, email, password: passwordForm.getValues("password") || undefined })
        }
      />
    </SettingsSection>
  );
}
