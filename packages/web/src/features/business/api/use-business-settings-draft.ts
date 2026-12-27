import {
  businessKeys,
  saveBusinessSettings,
} from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { toast } from "@/lib/toast";
import {
  businessSettingsDraftSchema,
  type BusinessSettingsDraftValues,
  DEFAULT_BUSINESS_PERMISSIONS,
  DEFAULT_BUYLIST_CONFIG,
  DEFAULT_SELL_PRICE_CONFIG,
  firstFormErrorPath,
  sortBuylistTiers,
  toSellPriceConfig,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function useBusinessSettingsDraft() {
  const { t } = useTranslation("business");
  const queryClient = useQueryClient();
  const { orgId, settings, access, isLoading } = useBusinessAccess();
  const values = useMemo<BusinessSettingsDraftValues>(
    () => ({
      buylist: settings?.buylist ?? DEFAULT_BUYLIST_CONFIG,
      sell: settings ? toSellPriceConfig(settings.sell) : DEFAULT_SELL_PRICE_CONFIG,
      permissions: settings?.permissions ?? DEFAULT_BUSINESS_PERMISSIONS,
    }),
    [settings],
  );

  const form = useForm<BusinessSettingsDraftValues>({
    resolver: zodResolver(businessSettingsDraftSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const save = async (draft: BusinessSettingsDraftValues) => {
    try {
      const result = await saveBusinessSettings({
        buylist: { ...draft.buylist, tiers: sortBuylistTiers(draft.buylist.tiers) },
        sell: draft.sell,
        permissions: draft.permissions,
      });
      if (!result.success || !result.data) {
        toast.error(result.message || t("settings.saveFailed"));
        return;
      }
      await queryClient.invalidateQueries({
        queryKey: businessKeys.settings(orgId),
      });
      form.reset({
        buylist: result.data.buylist,
        sell: toSellPriceConfig(result.data.sell),
        permissions: result.data.permissions,
      });
      toast.success(t("settings.saved"));
    } catch {
      toast.error(t("settings.saveFailed"));
    }
  };

  return {
    form,
    control: form.control,
    canManage: access?.canManagePricing ?? false,
    canManagePermissions: access?.canManageSettings ?? false,
    isLoading,
    isDirty: form.formState.isDirty,
    isSaving: form.formState.isSubmitting,
    save: () =>
      void form.handleSubmit(save, () => toast.error(t("common:validation.fixHighlighted")))(),
    findInvalidField: () =>
      new Promise<string | null>((resolve) => {
        void form.handleSubmit(
          () => resolve(null),
          (errors) => resolve(firstFormErrorPath(errors)),
        )();
      }),
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
