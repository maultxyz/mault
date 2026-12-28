import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { useOrg } from "@/features/companies/api/use-organization";
import { createSandboxOrganization } from "@/lib/api/admin";
import { ADMIN_ORGANIZATIONS_QUERY_KEY } from "@/lib/constants/admin";
import type { SandboxOrganizationDialogProps } from "@/lib/interfaces/admin";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  sandboxOrganizationRequestSchema,
  type SandboxOrganizationFormValues,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function SandboxCreateDialog({ organization, onClose }: SandboxOrganizationDialogProps) {
  const { t } = useTranslation("admin");
  const { setActiveOrg } = useOrg();
  const queryClient = useQueryClient();
  const formId = useId();
  const passwordId = useId();
  const form = useForm<SandboxOrganizationFormValues>({
    resolver: zodResolver(sandboxOrganizationRequestSchema),
    defaultValues: { password: "" },
  });
  const { isSubmitting, errors } = form.formState;

  async function openSandbox(orgId: string) {
    await setActiveOrg(orgId);
    window.location.assign("/app/home");
  }

  async function handleCreate({ password }: SandboxOrganizationFormValues) {
    if (!organization) return;
    try {
      const result = await createSandboxOrganization(organization.id, password);
      if (result.errorCode) {
        form.setError(
          "password",
          { message: t(`impersonationUsersManager.confirmDialog.${result.errorCode}`) },
          { shouldFocus: true },
        );
        return;
      }
      const sandbox = result.data;
      if (!sandbox) throw new Error(result.message);
      toast.success(t("organizations.sandbox.created", { name: sandbox.name }), {
        action: {
          label: t("organizations.sandbox.open"),
          onClick: () => void openSandbox(sandbox.id),
        },
      });
      void queryClient.invalidateQueries({ queryKey: ADMIN_ORGANIZATIONS_QUERY_KEY });
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t("organizations.sandbox.createFailed"),
      );
    }
  }

  return (
    <DynamicDialog
      open={!!organization}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
      title={t("organizations.sandbox.createTitle", { name: organization?.name ?? "" })}
      description={t("organizations.sandbox.createDescription")}
      footer={
        <>
          <Button variant="outline" disabled={isSubmitting} onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={formId} disabled={isSubmitting}>
            {isSubmitting
              ? t("organizations.sandbox.creating")
              : t("organizations.sandbox.createConfirm")}
          </Button>
        </>
      }
      footerClassName="flex-col-reverse md:flex-row"
    >
      <form
        id={formId}
        className="flex flex-col gap-3 p-0.5"
        onSubmit={form.handleSubmit(handleCreate)}
      >
        <p className="text-sm text-foreground/70">{t("organizations.sandbox.leftOut")}</p>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor={passwordId}>
            {t("impersonationUsersManager.confirmDialog.passwordLabel")}
          </FieldLabel>
          <PasswordInput
            id={passwordId}
            autoComplete="current-password"
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>
      </form>
    </DynamicDialog>
  );
}
