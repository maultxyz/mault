import { featureFlagsQueryOptions, saveFeatureFlags } from "@/features/admin/api/feature-flags";
import {
  featureFlagsFromFormValues,
  featureFlagsToFormValues,
} from "@/features/admin/lib/feature-flags-form";
import { billingKeys } from "@/features/billing/api/billing";
import { RESOLVED_FEATURE_FLAGS_QUERY_KEY } from "@/lib/constants/feature-flags";
import { EMPTY_FEATURE_FLAGS_FORM } from "@/lib/constants/admin";
import { requestWithToasts } from "@/lib/request-with-toasts";
import { featureFlagsFormSchema, type FeatureFlagsFormValues } from "@/schemas/feature-flags.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function useFeatureFlagsDraft() {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery(featureFlagsQueryOptions);

  const form = useForm<FeatureFlagsFormValues>({
    resolver: zodResolver(featureFlagsFormSchema),
    defaultValues: EMPTY_FEATURE_FLAGS_FORM,
    values: data ? featureFlagsToFormValues(data.flags) : undefined,
    resetOptions: { keepDirtyValues: true },
  });

  const save = (values: FeatureFlagsFormValues) =>
    requestWithToasts(() => saveFeatureFlags(featureFlagsFromFormValues(values)), {
      successMessage: t("featureFlags.saved"),
      failureMessage: t("featureFlags.saveFailed"),
      onSuccess: (saved) => {
        queryClient.setQueryData(featureFlagsQueryOptions.queryKey, saved);
        form.reset(featureFlagsToFormValues(saved.flags));
        void queryClient.invalidateQueries({ queryKey: billingKeys.root() });
        void queryClient.invalidateQueries({
          queryKey: RESOLVED_FEATURE_FLAGS_QUERY_KEY,
        });
      },
    });

  return {
    form,
    rolloutChangedAt: data?.rolloutChangedAt ?? {},
    isLoading: isPending && !isError,
    isError: isError && !data,
    refetch,
    save: form.handleSubmit(save),
  };
}
