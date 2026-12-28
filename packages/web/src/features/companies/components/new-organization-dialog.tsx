import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { useOrg } from "@/features/companies/api/use-organization";
import { useOrganizationLimit } from "@/features/companies/api/use-organization-limit";
import { createOrganization } from "@/lib/auth";
import type { NewOrganizationDialogProps } from "@/lib/interfaces/companies";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { organizationNameFormSchema, type OrganizationNameFormValues } from "@magic-vault/shared";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function NewOrganizationDialog({ open, onOpenChange }: NewOrganizationDialogProps) {
  const { t } = useTranslation("companies");
  const { setActiveOrg } = useOrg();
  const { newOrganizationStartsLocked } = useOrganizationLimit();

  const form = useForm<OrganizationNameFormValues>({
    resolver: zodResolver(organizationNameFormSchema),
    defaultValues: { name: "" },
  });

  async function handleCreate({ name }: OrganizationNameFormValues) {
    const result = await createOrganization(name.trim());
    if ("error" in result) {
      toast.error(result.error || t("failedToCreateOrganization"));
      return;
    }
    await setActiveOrg(result.id);
    form.reset();
    onOpenChange(false);
    toast.success(t("orgSwitcher.organizationCreated", { name: name.trim() }));
  }

  return (
    <DynamicDialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) form.reset();
      }}
      title={t("orgSwitcher.newOrganizationTitle")}
      description={t("orgSwitcher.newOrganizationDescription")}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("orgSwitcher.cancel")}
          </Button>
          <Button
            type="submit"
            form="create-org-form"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting
              ? t("creatingOrganization")
              : t("create")}
          </Button>
        </>
      }
      footerClassName="flex-col-reverse md:flex-row"
    >
      <form
        id="create-org-form"
        onSubmit={form.handleSubmit(handleCreate)}
        className="flex flex-col gap-3 md:gap-2"
      >
        {newOrganizationStartsLocked && (
          <Callout variant="info">
            {t("orgSwitcher.newOrganizationStartsLocked")}
          </Callout>
        )}
        <Input
          aria-label={t("organizationNamePlaceholder")}
          placeholder={t("organizationNamePlaceholder")}
          {...form.register("name")}
          autoFocus
        />
      </form>
    </DynamicDialog>
  );
}
