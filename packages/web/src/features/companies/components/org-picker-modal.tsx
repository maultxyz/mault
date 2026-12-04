import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { createOrganization } from "@/lib/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconBuilding, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import { useOrg } from "../api/use-organization";
import {
  organizationNameFormSchema,
  type OrganizationNameFormValues,
} from "@magic-vault/shared";

export function OrgPickerModal() {
  const { t } = useTranslation("companies");
  const [showCreate, setShowCreate] = useState(false);
  const { orgs, activeOrg, isLoading, setActiveOrg } = useOrg();
  const isCreateFormShown = showCreate || orgs.length === 0;

  const form = useForm<OrganizationNameFormValues>({
    resolver: zodResolver(organizationNameFormSchema),
    defaultValues: { name: "" },
  });

  async function handlePick(id: string) {
    await setActiveOrg(id);
  }

  async function handleCreate({ name }: OrganizationNameFormValues) {
    const result = await createOrganization(name.trim());
    if ("error" in result) {
      toast.error(result.error || t("failedToCreateOrganization"));
      return;
    }
    await handlePick(result.id);
    form.reset();
    setShowCreate(false);
  }

  return (
    <DynamicDialog
      open={!isLoading && !activeOrg}
      dismissible={false}
      title={t("orgPickerModal.title")}
      description={
        orgs.length === 0
          ? t("orgPickerModal.createToGetStarted")
          : t("orgPickerModal.selectOrCreate")
      }
    >
      <div className="flex flex-col gap-1.5">
        {orgs.map((org) => (
          <Button
            key={org.id}
            variant="outline"
            className="justify-start"
            onClick={() => handlePick(org.id)}
          >
            <IconBuilding size={14} />
            {org.name}
          </Button>
        ))}

        {!isCreateFormShown ? (
          <Button
            variant="ghost"
            className="justify-start"
            onClick={() => setShowCreate(true)}
          >
            <IconPlus size={14} />
            {t("newOrganization")}
          </Button>
        ) : (
          <form
            onSubmit={form.handleSubmit(handleCreate)}
            className="flex gap-2"
          >
            <Input
              aria-label={t("organizationNamePlaceholder")}
              placeholder={t("organizationNamePlaceholder")}
              {...form.register("name")}
              autoFocus
            />
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting
                ? t("creatingOrganization")
                : t("create")}
            </Button>
          </form>
        )}
      </div>
    </DynamicDialog>
  );
}
