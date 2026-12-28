import { SettingsSection } from "@/components/settings-section";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { OrgProfileEditorSectionProps } from "@/lib/interfaces/org-profile";
import {
  ORG_PROFILE_CONTACT_ADDRESS_MAX_LENGTH,
  ORG_PROFILE_CONTACT_EMAIL_MAX_LENGTH,
  ORG_PROFILE_CONTACT_PHONE_MAX_LENGTH,
  formatDevicePhoneNumber,
} from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function OrgProfileContactSection({ form, disabled }: OrgProfileEditorSectionProps) {
  const { t } = useTranslation("org-profile");
  const emailId = useId();
  const phoneId = useId();
  const addressId = useId();
  const errors = form.formState.errors.contact;

  return (
    <SettingsSection heading={t("contact.heading")} description={t("contact.description")}>
      <Field data-invalid={!!errors?.email}>
        <FieldLabel htmlFor={emailId}>{t("contact.emailLabel")}</FieldLabel>
        <Input
          id={emailId}
          type="email"
          maxLength={ORG_PROFILE_CONTACT_EMAIL_MAX_LENGTH}
          aria-invalid={!!errors?.email}
          disabled={disabled}
          {...form.register("contact.email")}
        />
        <FieldError errors={[errors?.email]} />
      </Field>
      <Field data-invalid={!!errors?.phone}>
        <FieldLabel htmlFor={phoneId}>{t("contact.phoneLabel")}</FieldLabel>
        <Input
          id={phoneId}
          type="tel"
          maxLength={ORG_PROFILE_CONTACT_PHONE_MAX_LENGTH}
          aria-invalid={!!errors?.phone}
          disabled={disabled}
          {...form.register("contact.phone", {
            onBlur: () => {
              const typed = form.getValues("contact.phone") ?? "";
              const formatted = formatDevicePhoneNumber(typed);
              if (formatted === typed) return;
              form.setValue("contact.phone", formatted, { shouldDirty: true, shouldValidate: true });
            },
          })}
        />
        <FieldError errors={[errors?.phone]} />
      </Field>
      <Field data-invalid={!!errors?.address}>
        <FieldLabel htmlFor={addressId}>{t("contact.addressLabel")}</FieldLabel>
        <Textarea
          id={addressId}
          rows={3}
          maxLength={ORG_PROFILE_CONTACT_ADDRESS_MAX_LENGTH}
          aria-invalid={!!errors?.address}
          disabled={disabled}
          {...form.register("contact.address")}
        />
        <FieldError errors={[errors?.address]} />
      </Field>
    </SettingsSection>
  );
}
