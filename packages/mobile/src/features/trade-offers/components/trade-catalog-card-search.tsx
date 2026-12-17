import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toTradeOfferCardOption } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { SearchInput } from "@/components/ui/search-input";
import { inPersonCatalogSearchQueryOptions } from "@/features/trade-offers/api/in-person-trades";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { IN_PERSON_TRADE_SEARCH_MIN_LENGTH } from "@/lib/constants/trade-offers";
import type { TradeCatalogCardSearchProps } from "@/lib/interfaces/trade-offers";

export function TradeCatalogCardSearch({ collectionGuid, gameKey, onAdd }: TradeCatalogCardSearchProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const hasSearchText = debouncedSearch.length >= IN_PERSON_TRADE_SEARCH_MIN_LENGTH;
  const results = useQuery(inPersonCatalogSearchQueryOptions(collectionGuid, debouncedSearch));
  const matches = hasSearchText ? (results.data?.cards ?? []).map((card) => toTradeOfferCardOption(card, gameKey)) : [];

  return (
    <>
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder={t("tradeOffers.inPerson.searchCatalog")}
        accessibilityLabel={t("tradeOffers.inPerson.searchCatalog")}
      />
      {matches.length > 0 ? (
        <ListGroup>
          {matches.map((option) => (
            <TradeCardRow
              key={option.cardId}
              name={option.name}
              subtitle={[
                option.setName || option.setCode.toUpperCase(),
                option.collectorNumber ? `#${option.collectorNumber}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              imageUrl={option.imageUrl}
              accessibilityHint={t("trade.tapToAdd")}
              onPress={() => {
                if (onAdd(option)) setSearch("");
              }}
            />
          ))}
        </ListGroup>
      ) : hasSearchText && !results.isFetching ? (
        <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
          {t("tradeOffers.inPerson.noResults")}
        </AppText>
      ) : null}
    </>
  );
}
