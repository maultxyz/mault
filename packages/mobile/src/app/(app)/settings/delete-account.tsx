import { zodResolver } from "@hookform/resolvers/zod";
import {
  organizationsBlockingAccountDeletion,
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
import { accountDeletionPlanQueryOptions, deleteAccount } from "@/features/account/api/account-deletion";
import { deleteAccountConfirmationSchema } from "@/features/account/lib/delete-account-schema";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { signOut, useSession } from "@/lib/auth/session";
import type { DeleteAccountConfirmationValues } from "@/lib/interfaces/forms";

export default function DeleteAccountScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const email = user?.email ?? "";
  const plan = useQuery(accountDeletionPlanQueryOptions());
  const blockingOrganizations = plan.data ? organizationsBlockingAccountDeletion(plan.data) : [];

  const confirmationForm = useForm<DeleteAccountConfirmationValues>({
    resolver: zodResolver(deleteAccountConfirmationSchema(email)),
    mode: "onChange",
    defaultValues: { confirmationEmail: "" },
  });

  const remove = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      queryClient.clear();
      void signOut().catch(() => undefined);
    },
    onError: () => void plan.refetch(),
  });

  const organizationOutcome = (organization: AccountDeletionOrganization) => {
    if (!organization.isDeletedWithAccount) return t("account.profile.deleteAccount.organizationLeft");
    return organization.otherMemberCount > 0
      ? t("account.profile.deleteAccount.organizationDeletedWithMembers", { count: organization.otherMemberCount })
      : t("account.profile.deleteAccount.organizationDeleted");
  };

  const deleteAfterEmailConfirmation = confirmationForm.handleSubmit(() => {
    if (plan.data) remove.mutate(plan.data);
  });

  return (
    <SettingsPage
      title={t("account.profile.deleteAccount.title")}
      isLoading={plan.isPending}
      isLoadError={plan.isError && !plan.data}
      isRetryingLoad={plan.isFetching}
      onRetryLoad={() => void plan.refetch()}
    >
      {plan.data ? (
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
          {blockingOrganizations.length > 0 ? (
            <Callout
              tone="warning"
              title={t("account.profile.deleteAccount.subscriptionBlocks", {
                names: blockingOrganizations.map((organization) => organization.name).join(", "),
              })}
            />
          ) : (
            <>
              {remove.isError ? <Callout tone="destructive" title={t("account.profile.deleteAccount.failed")} /> : null}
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
