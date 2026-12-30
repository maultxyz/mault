import { useQuery } from "@tanstack/react-query";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  ORG_PROFILE_CONTACT_ADDRESS_MAX_LENGTH,
  ORG_PROFILE_CONTACT_EMAIL_MAX_LENGTH,
  ORG_PROFILE_CONTACT_PHONE_MAX_LENGTH,
  formatDevicePhoneNumber,
} from "@magic-vault/shared";
import { TextField } from "@/components/ui/text-field";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { OrgProfileSectionProps } from "@/lib/interfaces/org-profile";

export function OrgProfileContactSection({ control, disabled }: OrgProfileSectionProps) {
  const { t } = useTranslation();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  if (billing.data?.featureFlags?.profileContact !== true) return null;
  return (
    <SettingsSection
      title={t("settings.orgProfile.contact.heading")}
      description={t("settings.orgProfile.contact.description")}
    >
      <Controller
        control={control}
        name="contact.email"
        render={({ field, fieldState }) => (
          <TextField
            inputRef={field.ref}
            label={t("settings.orgProfile.contact.emailLabel")}
            value={field.value ?? ""}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            maxLength={ORG_PROFILE_CONTACT_EMAIL_MAX_LENGTH}
            editable={!disabled}
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <Controller
        control={control}
        name="contact.phone"
        render={({ field, fieldState }) => (
          <TextField
            inputRef={field.ref}
            label={t("settings.orgProfile.contact.phoneLabel")}
            value={field.value ?? ""}
            onBlur={() => {
              field.onChange(formatDevicePhoneNumber(field.value ?? ""));
              field.onBlur();
            }}
            onChangeText={field.onChange}
            keyboardType="phone-pad"
            maxLength={ORG_PROFILE_CONTACT_PHONE_MAX_LENGTH}
            editable={!disabled}
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <Controller
        control={control}
        name="contact.address"
        render={({ field, fieldState }) => (
          <TextField
            inputRef={field.ref}
            label={t("settings.orgProfile.contact.addressLabel")}
            value={field.value ?? ""}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            multiline
            autoCapitalize="words"
            maxLength={ORG_PROFILE_CONTACT_ADDRESS_MAX_LENGTH}
            editable={!disabled}
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
    </SettingsSection>
  );
}
