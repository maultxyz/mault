import { collectionCardsKeys } from "@/features/collections/api/collection-cards";
import { useOrg } from "@/features/companies/api/use-organization";
import { toast } from "@/lib/toast";
import type { Result } from "@magic-vault/shared";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type {
  BusinessActionOptions,
  BusinessActionRefresh,
} from "@/lib/interfaces/business";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  businessKeys,
  businessSettingsQueryOptions,
  cardPricingQueryOptions,
  setCardAcquisitionCost,
} from "@/features/business/api/business";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";

export function useBusinessAccess() {
  const { activeOrg } = useOrg();
  const { data, isLoading } = useQuery(
    businessSettingsQueryOptions(activeOrg?.id),
  );
  return {
    orgId: activeOrg?.id,
    access: data?.access ?? null,
    settings: data?.settings ?? null,
    isLoading,
  };
}

function businessActionRefreshKeys(
  refreshes: readonly BusinessActionRefresh[] | undefined,
): QueryKey[] {
  if (!refreshes) return [businessKeys.root()];
  const overviewKey = [...businessKeys.root(), "overview"];
  const keysByRefresh: Record<BusinessActionRefresh, QueryKey[]> = {
    orders: [businessKeys.ordersRoot(), businessKeys.salesRoot(), overviewKey],
    intake: [businessKeys.intakeRoot(), businessKeys.buyPerformanceRoot(), overviewKey],
    pricing: [
      [...businessKeys.root(), "card-pricing"],
      [...businessKeys.root(), "card-sell-prices"],
      [...businessKeys.root(), "reprice"],
      businessKeys.pricingPipelineRoot(),
      [...businessKeys.root(), "marketplace-price-updates"],
      [...businessKeys.root(), "inventory-margin"],
      [...businessKeys.root(), "settings"],
      overviewKey,
    ],
    accuracy: [businessKeys.accuracyRoot()],
    cards: [],
  };
  return refreshes.flatMap((refresh) => keysByRefresh[refresh]);
}

export function useBusinessAction() {
  const { t } = useTranslation("business");
  const queryClient = useQueryClient();
  return useCallback(
    async <T>(
      action: () => Promise<Result<T>>,
      successMessage?: string,
      { refreshes }: BusinessActionOptions = {},
    ): Promise<Result<T> | null> => {
      const refresh = () => {
        if (!refreshes || refreshes.includes("cards")) {
          void queryClient.invalidateQueries({ queryKey: collectionCardsKeys.root() });
        }
        return Promise.all(
          businessActionRefreshKeys(refreshes).map((queryKey) =>
            queryClient.invalidateQueries({ queryKey }),
          ),
        );
      };
      try {
        const result = await action();
        if (!result.success) {
          toast.error(result.message || t("errors.generic"));
          return null;
        }
        if (successMessage) toast.success(successMessage);
        await refresh();
        return result;
      } catch {
        toast.error(t("errors.generic"));
        void refresh();
        return null;
      }
    },
    [queryClient, t],
  );
}

export function useSaveCardAcquisitionCost() {
  const { t } = useTranslation("cards");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  return useCallback(
    async (targetScanId: string, cost: number | null) => {
      try {
        const result = await setCardAcquisitionCost(targetScanId, { cost });
        if (!result.success) {
          toast.error(result.message || t("cardDetailPanel.pricePaidSaveFailed"));
        }
      } catch {
        toast.error(t("cardDetailPanel.pricePaidSaveFailed"));
      } finally {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: businessKeys.cardCost(activeOrg?.id, targetScanId),
          }),
          queryClient.invalidateQueries({
            queryKey: businessKeys.cardPricing(activeOrg?.id, targetScanId),
          }),
          queryClient.invalidateQueries({
            queryKey: businessKeys.intakeRoot(),
          }),
        ]);
      }
    },
    [activeOrg?.id, queryClient, t],
  );
}

export function useCardPricing(scanId: string | undefined) {
  const { activeOrg } = useOrg();
  const hasBusinessTools = useHasBusinessTools();
  const { data } = useQuery({
    ...cardPricingQueryOptions(activeOrg?.id, scanId),
    enabled: hasBusinessTools && !!activeOrg?.id && !!scanId,
  });
  const saveCardAcquisitionCost = useSaveCardAcquisitionCost();
  return { cardPricing: hasBusinessTools ? (data ?? null) : null, saveCardAcquisitionCost };
}
