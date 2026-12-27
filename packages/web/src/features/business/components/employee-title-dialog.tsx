import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { PermissionSwitchGroups } from "@/features/business/components/permission-switch-groups";
import { EMPLOYEE_TITLE_FORM_ID } from "@/lib/constants/business";
import type { EmployeeTitleDialogProps } from "@/lib/interfaces/business";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  employeeTitleFormSchema,
  type EmployeeTitleFormValues,
  NEW_EMPLOYEE_TITLE_PERMISSIONS,
} from "@magic-vault/shared";
import { IconLoader2 } from "@tabler/icons-react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function EmployeeTitleDialog({ title, titles, members, onOpenChange, onSave }: EmployeeTitleDialogProps) {
  const { t } = useTranslation("business");
  const form = useForm<EmployeeTitleFormValues>({
    resolver: zodResolver(employeeTitleFormSchema),
    defaultValues: {
      name: title?.name ?? "",
      permissions: title?.permissions ?? NEW_EMPLOYEE_TITLE_PERMISSIONS,
      memberUserIds: title
        ? members.filter((member) => member.titleGuid === title.guid).map((member) => member.userId)
        : [],
    },
  });
  const { errors, isSubmitting } = form.formState;

  async function save(values: EmployeeTitleFormValues) {
    if (await onSave(title, values)) onOpenChange(false);
  }

  return (
    <DynamicDialog
      open
      onOpenChange={onOpenChange}
      title={t(title ? "settings.employeeTitles.editTitle" : "settings.employeeTitles.add")}
      footer={
        <Button type="submit" form={EMPLOYEE_TITLE_FORM_ID} disabled={isSubmitting} className="w-full">
          {isSubmitting && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
          {t("settings.employeeTitles.save")}
        </Button>
      }
    >
      <form
        id={EMPLOYEE_TITLE_FORM_ID}
        className="flex flex-col gap-5 md:gap-4"
        onSubmit={form.handleSubmit(save)}
      >
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="employee-title-name">{t("settings.employeeTitles.name")}</FieldLabel>
          <Input
            id="employee-title-name"
            autoFocus
            placeholder={t("settings.employeeTitles.namePlaceholder")}
            aria-invalid={!!errors.name}
            {...form.register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-sm font-medium">{t("settings.employeeTitles.permissions")}</legend>
          <div className="md:-mx-3">
            <Controller
              control={form.control}
              name="permissions"
              render={({ field }) => (
                <PermissionSwitchGroups permissions={field.value} onChange={field.onChange} />
              )}
            />
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-sm font-medium">{t("settings.employeeTitles.people")}</legend>
          {members.length === 0 ? (
            <p className="text-xs text-foreground/70">{t("settings.employeeTitles.noPeople")}</p>
          ) : (
            <Controller
              control={form.control}
              name="memberUserIds"
              render={({ field }) => (
                <div className="flex flex-col divide-y divide-border">
                  {members.map((member) => {
                    const otherTitle = titles.find(
                      (entry) => entry.guid === member.titleGuid && entry.guid !== title?.guid,
                    );
                    return (
                      <label
                        key={member.userId}
                        className="flex min-h-11 items-center gap-3 py-2 text-sm md:min-h-0"
                      >
                        <Checkbox
                          aria-label={member.name}
                          checked={field.value.includes(member.userId)}
                          onCheckedChange={(checked) =>
                            field.onChange(
                              checked
                                ? [...field.value, member.userId]
                                : field.value.filter((userId) => userId !== member.userId),
                            )
                          }
                        />
                        <span className="min-w-0 flex-1 truncate">{member.name}</span>
                        {otherTitle && (
                          <span className="shrink-0 text-xs text-foreground/70">
                            {t("settings.employeeTitles.currentTitle", { name: otherTitle.name })}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            />
          )}
        </fieldset>
      </form>
    </DynamicDialog>
  );
}
