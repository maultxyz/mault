import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { markAllReadyToList, undoAllReadyToList, type ReadyToListScope } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { markReadyToList, undoReadyToList } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { invalidateCollectionCards } from "@/features/collections/api/collection-cards";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { BUSINESS_OVERVIEW_QUERY_KEY } from "@/lib/constants/business";
import { errorMessageWithReason } from "@/lib/error-reason";
import type { MarkReadyToListState } from "@/lib/interfaces/business";

export function useMarkReadyToList(): MarkReadyToListState {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const countText = (key: string, count: number) =>
    t(`business.readyToList.${key}`, { count, formattedCount: count.toLocaleString(i18n.language) });
  const refresh = (changedCollectionGuids: string[] = []) => {
    void queryClient.invalidateQueries({ queryKey: BUSINESS_OVERVIEW_QUERY_KEY });
    for (const guid of changedCollectionGuids) invalidateCollectionCards(queryClient, guid);
  };
  const showFailure = (key: string, error: unknown) => {
    refresh();
    showToast({ message: errorMessageWithReason(t(`business.readyToList.${key}`), error, t), tone: "destructive" });
  };

  const undo = useMutation({
    mutationFn: (markedAt: string) => undoAllReadyToList(markedAt, undoReadyToList),
    onSuccess: ({ unmarkedCardCount, changedCollectionGuids }) => {
      refresh(changedCollectionGuids);
      showToast({ message: countText("undone", unmarkedCardCount), tone: "success" });
    },
    onError: (error) => showFailure("undoFailed", error),
  });
  const mark = useMutation({
    mutationFn: (scope: ReadyToListScope) => markAllReadyToList(scope, markReadyToList),
    onSuccess: ({ markedAt, markedCardCount, skippedForReviewCardCount, changedCollectionGuids }) => {
      refresh(changedCollectionGuids);
      const hasMarkedCards = markedCardCount > 0;
      showToast({
        message: [
          hasMarkedCards ? countText("marked", markedCardCount) : t("business.readyToList.nothingMarked"),
          skippedForReviewCardCount > 0 ? countText("skippedForReview", skippedForReviewCardCount) : null,
        ]
          .filter(Boolean)
          .join(" "),
        tone: hasMarkedCards ? "success" : "default",
        action: hasMarkedCards
          ? { label: t("business.readyToList.undo"), onPress: () => undo.mutate(markedAt) }
          : undefined,
      });
    },
    onError: (error) => showFailure("markFailed", error),
  });

  return {
    canMarkAll:
      canListOnMarketplaces &&
      billing.data?.featureFlags?.quickListing === true &&
      !!access.data &&
      !access.data.isLocked &&
      access.data.canManageListings,
    isMarking: mark.isPending || undo.isPending,
    markAll: mark.mutate,
  };
}
