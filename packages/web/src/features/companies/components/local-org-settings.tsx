import { SettingsSection } from "@/components/settings-section";
import { DeleteDialog } from "@/components/delete-dialog";
import { SaveBar } from "@/components/save-bar";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useOrgLocal } from "@/features/companies/api/use-organization.local";
import { apiPut } from "@/lib/api/client";
import { setLocalActiveOrgId } from "@/lib/auth/local-active-org";
import { localDelete } from "@/lib/auth/local-api";
import { LOCAL_ORGS_QUERY_KEY } from "@/lib/constants/query";
import { invalidateAppQueries } from "@/lib/query-client";
import { toast } from "@/lib/toast";
import {
  organizationNameFormSchema,
  type OrganizationNameFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function LocalOrgSettings() {
  const { t } = useTranslation("companies");
  const { t: tSettings } = useTranslation("settings");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrgLocal();
  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const renameForm = useForm<OrganizationNameFormValues>({
    resolver: zodResolver(organizationNameFormSchema),
    defaultValues: { name: "" },
  });

  async function handleRename({ name }: OrganizationNameFormValues) {
    try {
      const res = await apiPut<{ success: boolean; message?: string }>(
        "/api/local-auth/organizations",
        { name },
      );
      if (!res.success) throw new Error(res.message);
      renameForm.reset();
      await queryClient.invalidateQueries({ queryKey: [LOCAL_ORGS_QUERY_KEY] });
      toast.success(t("orgSettings.organizationRenamed"));
    } catch (e: unknown) {
      toast.error(
        e instanceof Error && e.message
          ? e.message
          : t("orgSettings.failedToRename"),
      );
    }
  }

  async function handleDelete() {
    if (!activeOrg) return;
    try {
      const res = await localDelete<{ success: boolean; message?: string }>(
        "/api/local-auth/organizations",
      );
      if (!res.success) throw new Error(res.message);
      setLocalActiveOrgId(null);
      await queryClient.invalidateQueries({ queryKey: [LOCAL_ORGS_QUERY_KEY] });
      await invalidateAppQueries(queryClient);
      toast.success(t("orgSettings.organizationDeleted"));
    } catch (e: unknown) {
      toast.error(
        e instanceof Error && e.message
          ? e.message
          : t("orgSettings.failedToDelete"),
      );
    }
  }

  const isOwner = activeOrg?.role === "owner";
  const canManage = isOwner || activeOrg?.role === "admin";
  if (!activeOrg || !canManage) return null;

  const isDirty = renameForm.formState.isDirty;

  return (
    <SettingsSection heading={tSettings("organizations.heading")}>
      <div className="flex flex-col gap-6 md:gap-2">
        <form
          id="org-rename-form"
          onSubmit={renameForm.handleSubmit(handleRename)}
          className="flex flex-col gap-2"
        >
          <h3
            id="org-rename-heading"
            className="font-heading text-sm font-semibold"
          >
            {t("orgSettings.renameHeading", { name: activeOrg.name })}
          </h3>
          <Field data-invalid={!!renameForm.formState.errors.name}>
            <Input
              aria-labelledby="org-rename-heading"
              placeholder={activeOrg.name}
              aria-invalid={!!renameForm.formState.errors.name}
              {...renameForm.register("name")}
            />
            <FieldError errors={[renameForm.formState.errors.name]} />
          </Field>
        </form>
        <SaveBar
          show={isDirty}
          isSaving={renameForm.formState.isSubmitting}
          onSave={() => void renameForm.handleSubmit(handleRename)()}
          onDiscard={() => renameForm.reset()}
        />
        <UnsavedChangesGuard
          isDirty={isDirty}
          onDiscard={() => renameForm.reset()}
        />

        {isOwner && (
          <div className="flex flex-col gap-3 md:gap-2 bg-destructive rounded-lg p-4 text-destructive-foreground">
            <h3 className="font-heading text-sm font-semibold">
              {t("orgSettings.dangerZoneHeading")}
            </h3>
            <p className="text-sm">
              {t("orgSettings.deleteWarning", { name: activeOrg.name })}
            </p>
            <Button
              variant="secondary"
              onClick={() => setDeleteOrgOpen(true)}
            >
              {t("orgSettings.deleteOrganization")}
            </Button>
          </div>
        )}
      </div>

      <DeleteDialog
        open={deleteOrgOpen}
        onOpenChange={setDeleteOrgOpen}
        title={t("orgSettings.deleteOrganization")}
        description={t("orgSettings.deleteOrgDescription", {
          name: activeOrg.name,
        })}
        confirm={{ type: "name", name: activeOrg.name }}
        onConfirm={handleDelete}
      />
    </SettingsSection>
  );
}
