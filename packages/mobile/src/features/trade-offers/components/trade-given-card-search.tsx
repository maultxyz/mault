import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ownedCardSearchSubtitle } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SearchInput } from "@/components/ui/search-input";
import { SelectField } from "@/components/ui/select-field";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import {
  inPersonCollectionCardsQueryOptions,
  inPersonOwnedCardSearchQueryOptions,
} from "@/features/trade-offers/api/in-person-trades";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { IN_PERSON_GIVEN_ALL_COLLECTIONS, IN_PERSON_TRADE_SEARCH_MIN_LENGTH } from "@/lib/constants/trade-offers";
import type { TradeGivenCardSearchProps } from "@/lib/interfaces/trade-offers";
import { privateTitleIcon } from "@/lib/private-title-icon";

export function TradeGivenCardSearch({ selectedScanIds, onAdd }: TradeGivenCardSearchProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const collections = useQuery(collectionsQueryOptions(orgId));
  const [search, setSearch] = useState("");
  const [sourceGuid, setSourceGuid] = useState(IN_PERSON_GIVEN_ALL_COLLECTIONS);
  const [isSourceSheetOpen, setIsSourceSheetOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const sourceCollection = collections.data?.find((collection) => collection.guid === sourceGuid) ?? null;
  const isBrowsingCollection = !!sourceCollection;
  const hasSearchText = debouncedSearch.length >= IN_PERSON_TRADE_SEARCH_MIN_LENGTH;
  const ownedResults = useQuery({
    ...inPersonOwnedCardSearchQueryOptions(orgId, debouncedSearch),
    enabled: !!orgId && !isBrowsingCollection && hasSearchText,
  });
  const collectionCards = useInfiniteQuery(
    inPersonCollectionCardsQueryOptions(orgId, sourceCollection?.guid ?? null, debouncedSearch),
  );
  const selected = new Set(selectedScanIds);
  const matches = (
    isBrowsingCollection
      ? (collectionCards.data?.pages.flat() ?? [])
      : hasSearchText
        ? (ownedResults.data ?? [])
        : []
  ).filter((result) => !selected.has(result.scanId));
  const isAnswered = isBrowsingCollection
    ? collectionCards.isSuccess && !collectionCards.isFetching
    : hasSearchText && !ownedResults.isFetching;
  const searchLabel = isBrowsingCollection
    ? t("tradeOffers.inPerson.filterCollectionLabel")
    : t("tradeOffers.inPerson.searchOwnedLabel");

  return (
    <>
      <SelectField
        label={t("tradeOffers.inPerson.giveSource")}
        value={sourceCollection?.name ?? t("tradeOffers.inPerson.allCollections")}
        placeholder={t("tradeOffers.inPerson.allCollections")}
        onPress={() => setIsSourceSheetOpen(true)}
      />
      <SearchInput value={search} onChangeText={setSearch} placeholder={searchLabel} accessibilityLabel={searchLabel} />
      {matches.length > 0 ? (
        <ListGroup>
          {matches.map((result) => {
            const subtitle = ownedCardSearchSubtitle(result, t("trade.foil"));
            return (
              <TradeCardRow
                key={result.scanId}
                name={result.cardName}
                subtitle={subtitle}
                imageUrl={result.imageUrl}
                accessibilityHint={t("trade.tapToAdd")}
                onPress={() => {
                  const isAdded = onAdd({
                    scanId: result.scanId,
                    name: result.cardName,
                    subtitle,
                    imageUrl: result.imageUrl,
                  });
                  if (isAdded && !isBrowsingCollection) setSearch("");
                }}
              />
            );
          })}
        </ListGroup>
      ) : isAnswered ? (
        <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
          {isBrowsingCollection && !debouncedSearch
            ? t("tradeOffers.inPerson.noCollectionCards")
            : t("tradeOffers.inPerson.noResults")}
        </AppText>
      ) : null}
      {isBrowsingCollection && collectionCards.hasNextPage ? (
        <Button
          variant="secondary"
          label={t("tradeOffers.inPerson.loadMoreCards")}
          loading={collectionCards.isFetchingNextPage}
          onPress={() => void collectionCards.fetchNextPage()}
        />
      ) : null}
      <OptionSheet
        visible={isSourceSheetOpen}
        title={t("tradeOffers.inPerson.giveSource")}
        options={[
          { value: IN_PERSON_GIVEN_ALL_COLLECTIONS, label: t("tradeOffers.inPerson.allCollections") },
          ...(collections.data ?? []).map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) })),
        ]}
        selected={[sourceGuid]}
        onSelect={(guid) => {
          setIsSourceSheetOpen(false);
          if (guid !== sourceGuid) {
            setSourceGuid(guid);
            setSearch("");
          }
        }}
        onClose={() => setIsSourceSheetOpen(false)}
      />
    </>
  );
}
