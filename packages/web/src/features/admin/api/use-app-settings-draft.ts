import { appSettingsQueryOptions, saveAppSettings } from "@/features/admin/api/app-settings";
import {
  appSettingsFromFormValues,
  appSettingsToFormValues,
} from "@/features/admin/lib/app-settings-form";
import { billingKeys } from "@/features/billing/api/billing";
import { APP_SETTINGS_SECTION_FIELDS, EMPTY_APP_SETTINGS_FORM } from "@/lib/constants/admin";
import type { AppSettingsSection } from "@/lib/interfaces/admin";
import { requestWithToasts } from "@/lib/request-with-toasts";
import {
  appSettingsFormSchema,
  type AppSettingsFormValues,
} from "@/schemas/app-settings.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function useAppSettingsDraft() {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery(appSettingsQueryOptions);

  const form = useForm<AppSettingsFormValues>({
    resolver: zodResolver(appSettingsFormSchema),
    defaultValues: EMPTY_APP_SETTINGS_FORM,
    values: data ? appSettingsToFormValues(data.settings) : undefined,
    resetOptions: { keepDirtyValues: true },
  });

  const save = (values: AppSettingsFormValues) =>
    requestWithToasts(() => saveAppSettings(appSettingsFromFormValues(values)), {
      successMessage: t("appSettings.saved"),
      failureMessage: t("appSettings.saveFailed"),
      onSuccess: (saved) => {
        queryClient.setQueryData(appSettingsQueryOptions.queryKey, saved);
        form.reset(appSettingsToFormValues(saved.settings));
        void queryClient.invalidateQueries({ queryKey: billingKeys.root() });
      },
    });

  const restoreDefaults = (section: AppSettingsSection) => {
    if (!data) return;
    const defaults = appSettingsToFormValues(data.defaults);
    for (const fieldName of APP_SETTINGS_SECTION_FIELDS[section]) {
      form.setValue(fieldName, defaults[fieldName], { shouldDirty: true, shouldValidate: true });
    }
  };

  return {
    form,
    isLoading: isPending && !isError,
    isError: isError && !data,
    refetch,
    save: form.handleSubmit(save),
    restoreDefaults,
    shortLinkBaseUrls: data?.shortLinkBaseUrls ?? [],
    savedDataSections: data?.settings.dataSections ?? null,
  };
}
