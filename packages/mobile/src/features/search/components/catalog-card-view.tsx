import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { SearchInput } from "@/components/ui/search-input";
import { useToast } from "@/components/ui/toast-provider";
import { useAddCatalogCard } from "@/features/cards/api/add-catalog-card";
import { CardDetailArt } from "@/features/cards/components/card-detail-art";
import { CardDetailInfoSections } from "@/features/cards/components/card-detail-info-sections";
import { CardDetailSkeleton } from "@/features/cards/components/card-detail-skeleton";
import { CardDetailTitleBlock } from "@/features/cards/components/card-detail-title-block";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { catalogCardQueryOptions, rememberCatalogCard } from "@/features/search/api/catalog-card-search";
import { useCatalogGames } from "@/features/search/api/use-catalog-games";
import { CardPrintingsGrid } from "@/features/search/components/card-printings-grid";
import { requestGlobalSearch } from "@/features/search/lib/global-search-requests";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { GLOBAL_SEARCH_TAB_VIEW_KEY } from "@/lib/constants/search";
import { SPACING } from "@/lib/constants/theme";
import type { CatalogCardRouteParams, CatalogCardViewProps } from "@/lib/interfaces/search";
import { savedCardFinish, type PlayingCard } from "@magic-vault/shared";
import { privateTitleIcon } from "@/lib/private-title-icon";

export function CatalogCardView({ isSheet = false }: CatalogCardViewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const { id, gameKey, addToCollection, addToLocation, searchViewKey, searchQuery } =
    useLocalSearchParams<CatalogCardRouteParams>();
  const [searchText, setSearchText] = useState(searchQuery ?? "");
  const [titleBottom, setTitleBottom] = useState<number | null>(null);
  const [isTitleScrolledPast, setIsTitleScrolledPast] = useState(false);
  const { collections, collection: scanTargetCollection, collectionsQuery } = useScanTarget();
  const pricing = usePricing();
  const { showToast } = useToast();
  const addCard = useAddCatalogCard();
  const [pickerOpen, setPickerOpen] = useState(false);
  const queryClient = useQueryClient();
  const [selectedCardId, setSelectedCardId] = useState(id);
  const { catalogGames, isLoading: catalogGamesLoading } = useCatalogGames();
  const game = catalogGames.find((entry) => entry.gameKey === gameKey) ?? null;
  const cardQuery = useQuery({ ...catalogCardQueryOptions(game, selectedCardId), placeholderData: keepPreviousData });
  const card = cardQuery.data;
  const targets = collections.filter((collection) => collection.game?.key === gameKey);
  const requestedTarget = targets.find((collection) => collection.guid === addToCollection) ?? null;
  const defaultTarget =
    requestedTarget ?? targets.find((collection) => collection.guid === scanTargetCollection?.guid) ?? targets[0] ?? null;
  const addsDirectly = (targets.length === 1 || !!requestedTarget) && !!defaultTarget;
  const hasFailed = cardQuery.isError || (!cardQuery.isPending && !card) || (!game && !catalogGamesLoading);

  const searchAgain = () => {
    const query = searchText.trim();
    if (!query) return;
    if (searchViewKey) {
      requestGlobalSearch(searchViewKey, query);
      router.back();
      return;
    }
    requestGlobalSearch(GLOBAL_SEARCH_TAB_VIEW_KEY, query);
    router.navigate("/search");
  };

  const selectPrinting = (printing: PlayingCard) => {
    rememberCatalogCard(queryClient, gameKey, printing);
    setSelectedCardId(printing.id);
  };

  const add = (collectionGuid: string) => {
    if (!card) return;
    const target = targets.find((collection) => collection.guid === collectionGuid);
    if (!target) return;
    addCard.mutate(
      { collectionGuid, card, locationGuid: addToLocation || undefined },
      {
        onSuccess: () => {
          if (isSheet) router.back();
          showToast({
            message: t("catalogCard.added", { name: card.name, collection: target.name }),
            tone: "success",
            action: {
              label: t("catalogCard.view"),
              onPress: () => router.push({ pathname: "/collection/[guid]", params: { guid: target.guid } }),
            },
          });
        },
        onError: () => {
          if (isSheet) {
            Alert.alert(t("catalogCard.addFailed"), undefined, [
              { text: t("common.cancel"), style: "cancel" },
              { text: t("recovery.retry"), onPress: () => add(collectionGuid) },
            ]);
            return;
          }
          showToast({
            message: t("catalogCard.addFailed"),
            tone: "destructive",
            action: { label: t("recovery.retry"), onPress: () => add(collectionGuid) },
          });
        },
      },
    );
  };

  const bottomActions =
    card && targets.length > 0 ? (
      <Button
        style={{ flex: 1 }}
        icon="plus"
        label={
          addsDirectly && defaultTarget
            ? t("catalogCard.addTo", { collection: defaultTarget.name })
            : t("catalogCard.add")
        }
        loading={addCard.isPending}
        disabled={cardQuery.isPlaceholderData}
        onPress={() => {
          if (addsDirectly && defaultTarget) add(defaultTarget.guid);
          else setPickerOpen(true);
        }}
      />
    ) : null;

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={card && isTitleScrolledPast ? card.name : t("catalogCard.title")}
        onBack={isSheet ? undefined : () => router.back()}
      >
        {isSheet ? null : (
          <SearchInput
            value={searchText}
            onChangeText={setSearchText}
            onSubmit={searchAgain}
            placeholder={t("search.placeholder")}
            accessibilityLabel={t("search.placeholder")}
            onClear={() => setSearchText("")}
            clearAccessibilityLabel={t("search.clear")}
          />
        )}
      </PageHeader>
      <PinnedActionsLayout
        actions={bottomActions}
        actionsDirection="row"
        onScrollOffsetChange={(offsetY) => setIsTitleScrolledPast(titleBottom != null && offsetY > titleBottom)}
      >
        {hasFailed ? (
          <Callout
            tone="destructive"
            title={t("catalogCard.loadFailed")}
            action={
              <Button
                size="sm"
                variant="secondary"
                label={t("recovery.retry")}
                loading={cardQuery.isFetching}
                onPress={() => void cardQuery.refetch()}
              />
            }
          />
        ) : !card ? (
          <CardDetailSkeleton variant="catalog" />
        ) : (
          <>
            {targets.length === 0 && !collectionsQuery.isPending ? (
              <Callout tone="info" title={t("catalogCard.noCollection", { game: game?.gameName ?? "" })} />
            ) : null}
            <View onLayout={(event) => setTitleBottom(event.nativeEvent.layout.y + event.nativeEvent.layout.height)}>
              <CardDetailTitleBlock
                name={card.name}
                subtitle={card.typeLine}
                price={pricing.priceOf(card, { ...savedCardFinish(card), stamp: null })}
              />
            </View>
            <View style={{ flexDirection: "row", gap: SPACING.md, alignItems: "flex-start" }}>
              <CardDetailArt card={card} />
            </View>
            <CardDetailInfoSections card={card} gameKey={gameKey} lang={game?.lang} {...savedCardFinish(card)} stamp={null} />
            <CardPrintingsGrid
              game={game}
              openedCardId={id}
              selectedCardId={selectedCardId}
              onSelect={selectPrinting}
            />
          </>
        )}
      </PinnedActionsLayout>

      <OptionSheet
        visible={pickerOpen}
        title={t("catalogCard.chooseCollection")}
        options={targets.map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) }))}
        selected={defaultTarget ? [defaultTarget.guid] : []}
        onSelect={(collectionGuid) => {
          setPickerOpen(false);
          add(collectionGuid);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}
