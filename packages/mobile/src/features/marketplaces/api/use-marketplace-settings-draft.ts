import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import {
  marketplaceSettingsFormSchema,
  type MarketplaceSettingsFormValues,
  type MarketplaceStatusList,
  type Result,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import {
  marketplaceKeys,
  marketplaceStatusQueryOptions,
  saveMarketplaceSettings,
} from "@/features/marketplaces/api/marketplaces";
import { useActiveOrgId } from "@/hooks/use-org";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type { MarketplaceSettingsDraft } from "@/lib/interfaces/marketplaces";

export function useMarketplaceSettingsDraft(): MarketplaceSettingsDraft {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const { data, isError, isFetching, refetch } = useQuery(marketplaceStatusQueryOptions(orgId));
  const status = data?.data ?? null;
  const isLoadError = isError && !data;
  const [saveError, setSaveError] = useState(false);
  const values = useMemo<MarketplaceSettingsFormValues>(
    () => ({
      syncsStock: Object.fromEntries(
        (status?.marketplaces ?? []).map((marketplace) => [marketplace.marketplace, marketplace.syncsStock]),
      ),
    }),
    [status],
  );
  const form = useForm<MarketplaceSettingsFormValues>({
    resolver: zodResolver(marketplaceSettingsFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const submit = async (input: MarketplaceSettingsFormValues) => {
    setSaveError(false);
    const changed = (status?.marketplaces ?? []).filter(
      (marketplace) => (input.syncsStock[marketplace.marketplace] ?? false) !== marketplace.syncsStock,
    );
    try {
      let saved: MarketplaceStatusList | null = null;
      for (const marketplace of changed) {
        const result = await saveMarketplaceSettings(marketplace.marketplace, {
          syncsStock: input.syncsStock[marketplace.marketplace] ?? false,
        });
        if (result.errorCode) {
          showToast({ tone: "destructive", message: t(`settings.marketplaces.errors.${result.errorCode}`) });
          return;
        }
        saved = result.status;
      }
      if (saved) {
        queryClient.setQueryData<Result<MarketplaceStatusList>>(marketplaceKeys.status(orgId), {
          success: true,
          message: "",
          data: saved,
        });
      }
      form.reset(input);
      AccessibilityInfo.announceForAccessibility(t("common.changesSaved"));
    } catch {
      setSaveError(true);
    } finally {
      void queryClient.invalidateQueries({ queryKey: marketplaceKeys.root(orgId) });
    }
  };

  return {
    control: form.control,
    status,
    isUnavailable: data?.success === false,
    isLoading: !data && !isLoadError,
    isLoadError,
    isRetryingLoad: isLoadError && isFetching,
    retryLoad: () => void refetch(),
    refresh: () => queryClient.invalidateQueries({ queryKey: marketplaceKeys.root(orgId) }),
    isDirty: !!status && form.formState.isDirty,
    isSaving: form.formState.isSubmitting,
    saveError,
    save: () => {
      if (status?.canManage) void form.handleSubmit(submit)();
    },
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
