import { ConfirmDialog } from "@/components/confirm-dialog";
import { useOrg } from "@/features/companies/api/use-organization";
import { deleteSandboxOrganization } from "@/lib/api/admin";
import { ADMIN_ORGANIZATIONS_QUERY_KEY } from "@/lib/constants/admin";
import type { SandboxOrganizationDialogProps } from "@/lib/interfaces/admin";
import { toast } from "@/lib/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function SandboxDeleteDialog({ organization, onClose }: SandboxOrganizationDialogProps) {
  const { t } = useTranslation("admin");
  const { orgs, activeOrg, setActiveOrg } = useOrg();
  const queryClient = useQueryClient();
  const deletion = useMutation({
    mutationFn: async (orgId: string) => {
      const otherOrg = orgs.find((org) => org.id !== orgId);
      if (activeOrg?.id === orgId && otherOrg) await setActiveOrg(otherOrg.id);
      const result = await deleteSandboxOrganization(orgId);
      if (!result.success) throw new Error(result.message);
    },
    onSuccess: (_, orgId) => {
      if (orgs.some((org) => org.id === orgId)) {
        window.location.reload();
        return;
      }
      toast.success(t("organizations.sandbox.deleteQueued"));
      void queryClient.invalidateQueries({ queryKey: ADMIN_ORGANIZATIONS_QUERY_KEY });
      onClose();
    },
    onError: (error) => toast.error(error.message || t("organizations.sandbox.deleteFailed")),
  });

  return (
    <ConfirmDialog
      open={!!organization}
      onOpenChange={(open) => {
        if (!open && !deletion.isPending) onClose();
      }}
      title={t("organizations.sandbox.deleteTitle", { name: organization?.name ?? "" })}
      description={t("organizations.sandbox.deleteDescription")}
      confirmLabel={t("organizations.sandbox.deleteConfirm")}
      cancelLabel={t("cancel")}
      isPending={deletion.isPending}
      destructive
      onConfirm={() => {
        if (organization) deletion.mutate(organization.id);
      }}
    />
  );
}
