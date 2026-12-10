import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ORG_SUBDOMAIN_MAX_LENGTH } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useOrgSubdomain } from "@/features/org-profile/api/use-org-subdomain";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { OrgProfileSubdomainEditorProps } from "@/lib/interfaces/org-profile";

export function OrgProfileSubdomainEditor({ domains }: OrgProfileSubdomainEditorProps) {
  const { t } = useTranslation();
  const subdomain = useOrgSubdomain(domains);

  return (
    <View style={{ gap: SPACING.sm }}>
      <Controller
        control={subdomain.control}
        name="subdomain"
        render={({ field, fieldState }) => (
          <>
            <TextField
              label={t("settings.orgProfile.domains.subdomain.label")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect={false}
              keyboardType="url"
              maxLength={ORG_SUBDOMAIN_MAX_LENGTH}
              editable={domains.canEdit && !subdomain.isSaving}
              returnKeyType="done"
              onSubmitEditing={subdomain.save}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
            <AppText size="xs" tone="secondary">
              {t("settings.orgProfile.domains.subdomain.preview", {
                hostname: `${field.value.trim().toLowerCase() || "…"}.${domains.subdomainRootHostname}`,
              })}
            </AppText>
          </>
        )}
      />
      <AppText size="xs" tone="secondary">
        {t("settings.orgProfile.domains.subdomain.description")}
      </AppText>
      {domains.canEdit && subdomain.isDirty ? (
        <Button
          label={t("settings.orgProfile.domains.subdomain.save")}
          loading={subdomain.isSaving}
          onPress={subdomain.save}
        />
      ) : null}
    </View>
  );
}
