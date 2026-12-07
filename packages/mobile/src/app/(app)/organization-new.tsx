import { zodResolver } from "@hookform/resolvers/zod";
import { organizationNameFormSchema, type OrganizationNameFormValues } from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { TextField } from "@/components/ui/text-field";
import { createOrganization } from "@/features/org/api/organization";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { refreshOrganizations, setActiveOrg, useSession } from "@/lib/auth/session";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function OrganizationNewScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const accountName = useSession().user?.name?.trim() ?? "";
  const form = useForm<OrganizationNameFormValues>({
    resolver: zodResolver(organizationNameFormSchema),
    defaultValues: { name: accountName },
  });

  const create = useMutation({
    mutationFn: async ({ name }: OrganizationNameFormValues) => {
      const organizationId = await createOrganization(name.trim());
      await refreshOrganizations();
      return organizationId;
    },
    onSuccess: (organizationId) => {
      queryClient.clear();
      setActiveOrg(organizationId);
      router.back();
    },
  });

  const submit = form.handleSubmit((values) => create.mutate(values));

  return (
    <SettingsPage title={t("home.organizationNew.title")}>
      <AppText tone="secondary">{t("home.organizationNew.description")}</AppText>
      {create.isError ? <Callout tone="destructive" title={t("home.organizationNew.failed")} error={create.error} /> : null}
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            label={t("home.organizationNew.nameLabel")}
            value={field.value}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            error={translateFormErrorMessage(t, fieldState.error?.message)}
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
          />
        )}
      />
      <Button
        label={t("home.organizationNew.submit")}
        loading={create.isPending}
        disabled={create.isPending}
        onPress={() => void submit()}
      />
    </SettingsPage>
  );
}
