import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { personalApiKeyFormSchema, type PersonalApiKeyFormValues } from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { TextField } from "@/components/ui/text-field";
import { SecretReveal } from "@/features/integrations/components/secret-reveal";
import { useDiscardChangesGuard } from "@/features/settings/lib/use-leave-guard";
import { createPersonalApiKey } from "@/features/account/api/local-account";
import { useTheme } from "@/hooks/use-theme";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function NewPersonalApiKeyScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const [rawKey, setRawKey] = useState<string | null>(null);
  const form = useForm<PersonalApiKeyFormValues>({
    resolver: zodResolver(personalApiKeyFormSchema),
    defaultValues: { name: "" },
  });
  useDiscardChangesGuard(form.formState.isDirty && !rawKey);
  const create = useMutation({
    mutationFn: (values: PersonalApiKeyFormValues) => createPersonalApiKey(values.name.trim()),
    onSuccess: (created) => {
      setRawKey(created.rawKey);
      AccessibilityInfo.announceForAccessibility(t("account.personalApiKeys.revealTitle"));
      void queryClient.invalidateQueries({ queryKey: ["personal-api-keys"] });
    },
  });

  if (rawKey) {
    return (
      <SecretReveal
        title={t("account.personalApiKeys.revealTitle")}
        description={t("account.personalApiKeys.revealDescription")}
        secret={rawKey}
        copyLabel={t("settings.apiKeys.copy")}
        copiedLabel={t("account.personalApiKeys.copied")}
        copyFailedLabel={t("account.personalApiKeys.copyFailed")}
        shareLabel={t("settings.apiKeys.share")}
        doneLabel={t("account.personalApiKeys.revealDone")}
      />
    );
  }

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("account.personalApiKeys.createTitle")} subtitle={t("account.personalApiKeys.createDescription")} />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            label={t("account.personalApiKeys.create")}
            loading={create.isPending}
            onPress={form.handleSubmit((values) => create.mutate(values))}
          />
        }
      >
        {create.isError ? <Callout tone="destructive" title={t("account.personalApiKeys.createFailed")} error={create.error} /> : null}
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              label={t("account.personalApiKeys.nameLabel")}
              placeholder={t("account.personalApiKeys.namePlaceholder")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              returnKeyType="done"
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
      </PinnedActionsLayout>
    </View>
  );
}
