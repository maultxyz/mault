import { zodResolver } from "@hookform/resolvers/zod";
import {
  accountDeletionFailureReason,
  accountDeletionReauthentication,
  organizationsWithSubscriptionCancelledByAccountDeletion,
  type AccountDeletionOrganization,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { TextField } from "@/components/ui/text-field";
import { linkedSignInAccountsQueryOptions } from "@/features/account/api/account";
import {
  accountDeletionPlanQueryOptions,
  authSessionCreatedAtQueryOptions,
  deleteAccount,
} from "@/features/account/api/account-deletion";
import { deleteAccountConfirmationSchema } from "@/features/account/lib/delete-account-schema";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { NeonAuthRequestError } from "@/lib/auth/neon-auth-request-error";
import { signOut, useSession } from "@/lib/auth/session";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { DeleteAccountConfirmationValues } from "@/lib/interfaces/forms";

export default function DeleteAccountScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const email = user?.email ?? "";
  const plan = useQuery(accountDeletionPlanQueryOptions());
  const linkedSignInAccounts = useQuery(linkedSignInAccountsQueryOptions());
  const sessionCreatedAt = useQuery(authSessionCreatedAtQueryOptions());
  const reauthentication =
    linkedSignInAccounts.data && sessionCreatedAt.data
      ? accountDeletionReauthentication(linkedSignInAccounts.data, sessionCreatedAt.data)
      : null;
  const organizationsWithCancelledSubscription = plan.data
    ? organizationsWithSubscriptionCancelledByAccountDeletion(plan.data)
    : [];

  const confirmationForm = useForm<DeleteAccountConfirmationValues>({
    resolver: zodResolver(deleteAccountConfirmationSchema(email, reauthentication === "password")),
    mode: "onChange",
    defaultValues: { confirmationEmail: "", password: "" },
  });

  const remove = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      queryClient.clear();
      void signOut().catch(() => undefined);
    },
    onError: (error) => {
      if (accountDeletionFailureReasonOf(error) === "invalidPassword") {
        confirmationForm.setError("password", { message: t("account.profile.deleteAccount.invalidPassword") });
      }
      void plan.refetch();
      void sessionCreatedAt.refetch();
    },
  });
  const failureReason = remove.isError ? accountDeletionFailureReasonOf(remove.error) : null;

  const organizationOutcome = (organization: AccountDeletionOrganization) => {
    if (!organization.isDeletedWithAccount) return t("account.profile.deleteAccount.organizationLeft");
    return organization.otherMemberCount > 0
      ? t("account.profile.deleteAccount.organizationDeletedWithMembers", { count: organization.otherMemberCount })
      : t("account.profile.deleteAccount.organizationDeleted");
  };

  const deleteAfterEmailConfirmation = confirmationForm.handleSubmit(({ password }) => {
    if (plan.data) remove.mutate({ plan: plan.data, email, password: password || undefined });
  });

  return (
    <SettingsPage
      title={t("account.profile.deleteAccount.title")}
      isLoading={plan.isPending || linkedSignInAccounts.isPending || sessionCreatedAt.isPending}
      isLoadError={
        (plan.isError && !plan.data) ||
        (linkedSignInAccounts.isError && !linkedSignInAccounts.data) ||
        (sessionCreatedAt.isError && !sessionCreatedAt.data)
      }
      isRetryingLoad={plan.isFetching || linkedSignInAccounts.isFetching || sessionCreatedAt.isFetching}
      onRetryLoad={() => {
        void plan.refetch();
        void linkedSignInAccounts.refetch();
        void sessionCreatedAt.refetch();
      }}
    >
      {plan.data && reauthentication ? (
        <>
          <AppText tone="secondary">{t("account.profile.deleteAccount.description")}</AppText>
          {plan.data.organizations.length > 0 ? (
            <SettingsSection title={t("account.profile.deleteAccount.organizationsHeading")}>
              <ListGroup>
                {plan.data.organizations.map((organization) => (
                  <ListRow
                    key={organization.id}
                    title={organization.name}
                    subtitle={organizationOutcome(organization)}
                    subtitleNumberOfLines={3}
                  />
                ))}
              </ListGroup>
            </SettingsSection>
          ) : null}
          {organizationsWithCancelledSubscription.length > 0 ? (
            <Callout
              tone="warning"
              title={t("account.profile.deleteAccount.subscriptionCancelled", {
                names: organizationsWithCancelledSubscription.map((organization) => organization.name).join(", "),
              })}
            />
          ) : null}
          {failureReason ? (
            <Callout tone="destructive" title={t(`account.profile.deleteAccount.${failureReason}`)} />
          ) : null}
          {reauthentication === "signInAgain" ? (
            <>
              <Callout tone="info" title={t("account.profile.deleteAccount.signInAgain")} />
              <Button
                variant="secondary"
                label={t("account.profile.deleteAccount.signInAgainButton")}
                onPress={() => void signOut().catch(() => undefined)}
              />
            </>
          ) : (
            <>
              {reauthentication === "password" ? (
                <Controller
                  control={confirmationForm.control}
                  name="password"
                  render={({ field, fieldState }) => (
                    <TextField
                      label={t("account.profile.deleteAccount.passwordLabel")}
                      value={field.value}
                      onBlur={field.onBlur}
                      onChangeText={field.onChange}
                      secureTextEntry
                      autoComplete="password"
                      textContentType="password"
                      autoCapitalize="none"
                      error={translateFormErrorMessage(t, fieldState.error?.message)}
                    />
                  )}
                />
              ) : null}
              <Controller
                control={confirmationForm.control}
                name="confirmationEmail"
                render={({ field }) => (
                  <TextField
                    label={t("account.profile.deleteAccount.confirmLabel", { email })}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChangeText={field.onChange}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="done"
                  />
                )}
              />
              <Button
                variant="destructive"
                icon="trash"
                label={t("account.profile.deleteAccount.confirm")}
                disabled={!confirmationForm.formState.isValid}
                loading={remove.isPending}
                onPress={() => void deleteAfterEmailConfirmation()}
              />
            </>
          )}
        </>
      ) : null}
    </SettingsPage>
  );
}

function accountDeletionFailureReasonOf(error: unknown) {
  return accountDeletionFailureReason(error instanceof NeonAuthRequestError ? error.code : null);
}
