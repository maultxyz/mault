import { Callout } from "@/components/callout";
import { DeleteDialog } from "@/components/delete-dialog";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import {
  accountDeletionPlanQueryOptions,
  deleteAccount,
} from "@/features/account/api/account-deletion";
import { useSignOut } from "@/features/account/api/use-sign-out";
import { useAuthSession } from "@/lib/auth";
import { toast } from "@/lib/toast";
import {
  organizationsWithSubscriptionCancelledByAccountDeletion,
  type AccountDeletionOrganization,
} from "@magic-vault/shared";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function DeleteAccountSection() {
  const { t } = useTranslation("account");
  const { data: session } = useAuthSession();
  const signOut = useSignOut();
  const [isConfirming, setIsConfirming] = useState(false);
  const plan = useQuery(accountDeletionPlanQueryOptions());
  const remove = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => signOut().catch(() => window.location.replace("/")),
    onError: () => {
      toast.error(t("deleteAccount.failed"));
      void plan.refetch();
    },
  });

  const email = session?.user?.email ?? "";
  if (!plan.data || !email) return null;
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
        <Button variant="destructive" disabled={remove.isPending} onClick={() => setIsConfirming(true)}>
          {t("deleteAccount.button")}
        </Button>
      </div>
      <DeleteDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={t("deleteAccount.heading")}
        description={t("deleteAccount.dialogDescription")}
        confirm={{ type: "name", name: email }}
        confirmLabel={t("deleteAccount.confirm")}
        onConfirm={() => remove.mutate(accountDeletionPlan)}
      />
    </SettingsSection>
  );
}
