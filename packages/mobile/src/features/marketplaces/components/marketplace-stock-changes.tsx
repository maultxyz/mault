import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert, Linking, View } from "react-native";
import { marketplaceByKey, type MarketplaceStockRemoval, type MarketplaceStockRemovalList } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useToast } from "@/components/ui/toast-provider";
import {
  marketplaceKeys,
  marketplaceStockRemovalsQueryOptions,
  markMarketplaceStockRemoved,
  sendMarketplaceStockChanges,
} from "@/features/marketplaces/api/marketplaces";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import type { MarketplaceStockChangesProps } from "@/lib/interfaces/marketplaces";

export function MarketplaceStockChanges({ status, canManage }: MarketplaceStockChangesProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const marketplace = marketplaceByKey(status.marketplace);
  const isChecklist = marketplace?.integration.stockSync !== "automatic";
  const removalsOptions = marketplaceStockRemovalsQueryOptions(orgId, status.marketplace, isChecklist);
  const removals = useQuery(removalsOptions);
  const name = marketplace?.name ?? status.marketplace;
  const refresh = () => void queryClient.invalidateQueries({ queryKey: marketplaceKeys.root(orgId) });

  const sendNow = useMutation({
    mutationFn: () => sendMarketplaceStockChanges(status.marketplace),
    onSuccess: (result) =>
      showToast(
        result.errorCode
          ? { tone: "destructive", message: t("settings.marketplaces.sendFailed", { marketplace: name }) }
          : { tone: "success", message: t("settings.marketplaces.sent", { count: result.removedCount, marketplace: name }) },
      ),
    onError: () => showToast({ tone: "destructive", message: t("settings.marketplaces.sendFailed", { marketplace: name }) }),
    onSettled: refresh,
  });

  const markRemoved = useMutation({
    mutationFn: (picked: MarketplaceStockRemoval[]) =>
      markMarketplaceStockRemoved(
        status.marketplace,
        picked.flatMap((removal) => removal.removalIds),
      ),
    onMutate: async (picked) => {
      await queryClient.cancelQueries({ queryKey: removalsOptions.queryKey });
      const previous = queryClient.getQueryData<MarketplaceStockRemovalList>(removalsOptions.queryKey);
      queryClient.setQueryData<MarketplaceStockRemovalList>(removalsOptions.queryKey, (current) =>
        current
          ? {
              removals: current.removals.filter((removal) => !picked.includes(removal)),
              totalCount: Math.max(0, current.totalCount - picked.reduce((sum, removal) => sum + removal.removalIds.length, 0)),
            }
          : current,
      );
      return { previous };
    },
    onSuccess: (_result, picked) =>
      showToast({
        tone: "success",
        message: t("settings.marketplaces.removals.markedRemoved", {
          count: picked.reduce((sum, removal) => sum + removal.quantity, 0),
        }),
      }),
    onError: (_error, _picked, context) => {
      queryClient.setQueryData(removalsOptions.queryKey, context?.previous);
      showToast({ tone: "destructive", message: t("settings.marketplaces.removals.markFailed") });
    },
    onSettled: refresh,
  });

  if (!marketplace) return null;

  if (!isChecklist) {
    return (
      <View style={{ gap: SPACING.sm }}>
        <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
          {status.pendingStockRemovalCount > 0
            ? t("settings.marketplaces.pending", { count: status.pendingStockRemovalCount, marketplace: name })
            : t("settings.marketplaces.nothingPending", { marketplace: name })}
        </AppText>
        {canManage && status.pendingStockRemovalCount > 0 ? (
          <Button
            label={t("settings.marketplaces.sendNow")}
            icon="send"
            variant="secondary"
            loading={sendNow.isPending}
            onPress={() => sendNow.mutate()}
          />
        ) : null}
      </View>
    );
  }

  if (removals.isError && !removals.data) {
    return <Callout tone="destructive" title={t("settings.marketplaces.removals.loadFailed")} error={removals.error} />;
  }
  const list = removals.data;
  if (!list) return null;
  if (list.removals.length === 0) {
    return (
      <AppText size="sm" tone="secondary">
        {t("settings.marketplaces.removals.empty", { marketplace: name })}
      </AppText>
    );
  }

  const showActions = (removal: MarketplaceStockRemoval) => {
    const sellerListingUrl = removal.sellerListingUrl;
    Alert.alert(removal.name, undefined, [
      ...(sellerListingUrl
        ? [
            {
              text: t("settings.marketplaces.removals.open", { marketplace: name }),
              onPress: () => void Linking.openURL(sellerListingUrl),
            },
          ]
        : []),
      { text: t("settings.marketplaces.removals.markRemoved"), onPress: () => markRemoved.mutate([removal]) },
      { text: t("settings.marketplaces.cancel"), style: "cancel" },
    ]);
  };

  const shownCount = list.removals.reduce((sum, removal) => sum + removal.removalIds.length, 0);
  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" weight="semibold" accessibilityRole="header">
        {t("settings.marketplaces.removals.heading", { marketplace: name })}
      </AppText>
      <ListGroup>
        {list.removals.map((removal) => (
          <ListRow
            key={removal.removalIds[0]}
            title={removal.name}
            subtitle={[
              removal.setName,
              removal.collectorNumber ? `#${removal.collectorNumber}` : null,
              removal.condition,
              removal.isFoil ? t("settings.marketplaces.removals.foil") : null,
              removal.language?.toUpperCase() ?? null,
              t(`settings.marketplaces.removals.reasons.${removal.reason}`),
            ]
              .filter(Boolean)
              .join(" · ")}
            value={t("settings.marketplaces.removals.quantity", { count: removal.quantity })}
            onPress={() => showActions(removal)}
            accessibilityHint={t("settings.marketplaces.removals.actionsHint")}
          />
        ))}
      </ListGroup>
      {list.totalCount > shownCount ? (
        <AppText size="sm" tone="secondary">
          {t("settings.marketplaces.removals.more", { shown: shownCount, total: list.totalCount })}
        </AppText>
      ) : null}
      <Button
        label={t("settings.marketplaces.removals.markAllRemoved")}
        icon="checkAll"
        variant="secondary"
        loading={markRemoved.isPending}
        onPress={() => markRemoved.mutate(list.removals)}
      />
    </View>
  );
}
