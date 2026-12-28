import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { useImpersonation } from "@/hooks/use-impersonation";
import type { ImpersonationStartDialogProps } from "@/lib/interfaces/admin";
import { toast } from "@/lib/toast";
import {
  impersonationStartFormSchema,
  type ImpersonationStartFormValues,
} from "@/schemas/impersonation.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ImpersonationStartDialog({
  target,
  organizationId,
  onClose,
}: ImpersonationStartDialogProps) {
  const { t } = useTranslation("admin");
  const { start } = useImpersonation();
  const formId = useId();
  const passwordId = useId();
  const [isStarting, setIsStarting] = useState(false);
  const form = useForm<ImpersonationStartFormValues>({
    resolver: zodResolver(impersonationStartFormSchema),
    defaultValues: { access: "view", password: "" },
  });
  const access = useWatch({ control: form.control, name: "access" });
  const passwordError = form.formState.errors.password;

  async function handleStart(values: ImpersonationStartFormValues) {
    if (!target) return;
    setIsStarting(true);
    try {
      const errorCode = await start(
        target.id,
        organizationId,
        values.access === "edit"
          ? { allowsEdits: true, password: values.password }
          : { allowsEdits: false },
      );
      if (!errorCode) return;
      form.setError(
        "password",
        { message: t(`impersonationUsersManager.confirmDialog.${errorCode}`) },
        { shouldFocus: true },
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : t("impersonationUsersManager.toasts.startError"),
      );
    }
    setIsStarting(false);
  }

  return (
    <DynamicDialog
      open={!!target}
      onOpenChange={(open) => {
        if (!open && !isStarting) onClose();
      }}
      title={t("impersonationUsersManager.confirmDialog.title")}
      description={t("impersonationUsersManager.confirmDialog.description", {
        email: target?.email ?? "",
      })}
      footer={
        <>
          <Button variant="outline" disabled={isStarting} onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={formId} disabled={isStarting}>
            {isStarting ? t("starting") : t("impersonationUsersManager.confirmDialog.confirm")}
          </Button>
        </>
      }
      footerClassName="flex-col-reverse md:flex-row"
    >
      <form
        id={formId}
        className="flex flex-col gap-3 p-0.5"
        onSubmit={form.handleSubmit(handleStart)}
      >
        <ResponsiveSegmented
          items={[
            { key: "view", label: t("impersonationUsersManager.confirmDialog.viewOnly") },
            { key: "edit", label: t("impersonationUsersManager.confirmDialog.canEdit") },
          ]}
          value={access}
          onChange={(nextAccess) => {
            form.setValue("access", nextAccess);
            form.resetField("password");
          }}
          label={t("impersonationUsersManager.confirmDialog.accessLabel")}
        />
        <p className="text-sm text-foreground/70" role="status">
          {t(
            access === "edit"
              ? "impersonationUsersManager.confirmDialog.canEditHint"
              : "impersonationUsersManager.confirmDialog.viewOnlyHint",
          )}
        </p>
        {access === "edit" && (
          <Field data-invalid={!!passwordError}>
            <FieldLabel htmlFor={passwordId}>
              {t("impersonationUsersManager.confirmDialog.passwordLabel")}
            </FieldLabel>
            <PasswordInput
              id={passwordId}
              autoComplete="current-password"
              {...form.register("password")}
            />
            <FieldError errors={[passwordError]} />
          </Field>
        )}
      </form>
    </DynamicDialog>
  );
}
