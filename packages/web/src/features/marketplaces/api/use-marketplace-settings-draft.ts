import { useOrg } from "@/features/companies/api/use-organization";
import {
  marketplaceKeys,
  marketplaceStatusQueryOptions,
  saveMarketplaceSettings,
} from "@/features/marketplaces/api/marketplaces";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { toast } from "@/lib/toast";
import {
  marketplaceSettingsFormSchema,
  type MarketplaceSettingsFormValues,
  type MarketplaceStatusList,
  type Result,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function useMarketplaceSettingsDraft() {
  const { t } = useTranslation("settings");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const statusQuery = useQuery(marketplaceStatusQueryOptions(orgId));
  const status = statusQuery.data?.data ?? null;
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

  const save = async (input: MarketplaceSettingsFormValues) => {
    const changed = (status?.marketplaces ?? []).filter(
      (marketplace) => (input.syncsStock[marketplace.marketplace] ?? false) !== marketplace.syncsStock,
    );
    let saved: MarketplaceStatusList | null = null;
    try {
      for (const marketplace of changed) {
        const result = await saveMarketplaceSettings(marketplace.marketplace, {
          syncsStock: input.syncsStock[marketplace.marketplace] ?? false,
        });
        if (!result.success || !result.data || result.data.errorCode) {
          toast.error(
            result.data?.errorCode === "notAllowed" ? t("marketplaces.managersOnly") : t("marketplaces.saveFailed"),
          );
          return;
        }
        saved = result.data.status;
      }
    } catch {
      toast.error(t("marketplaces.saveFailed"));
      return;
    } finally {
      void queryClient.invalidateQueries({ queryKey: marketplaceKeys.root(orgId) });
    }
    if (saved) {
      queryClient.setQueryData<Result<MarketplaceStatusList>>(marketplaceKeys.status(orgId), {
        success: true,
        message: "",
        data: saved,
      });
    }
    form.reset(input);
    toast.success(t("marketplaces.saved"));
  };

  return {
    orgId,
    control: form.control,
    status,
    isUnavailable: statusQuery.data?.success === false,
    isLoading: statusQuery.isPending,
    isError: statusQuery.isError,
    refetch: statusQuery.refetch,
    isDirty: form.formState.isDirty,
    isSaving: form.formState.isSubmitting,
    save: () => void form.handleSubmit(save)(),
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
