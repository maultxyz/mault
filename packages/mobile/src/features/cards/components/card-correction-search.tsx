import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardRow } from "@/components/cards/card-row";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SearchInput } from "@/components/ui/search-input";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { cardSearchQueryOptions } from "@/features/cards/api/card-search";
import { cardSearchSetsQueryOptions } from "@/features/cards/api/card-sets";
import { ANY_SET_OPTION, CARD_SET_PICKER_LIMIT } from "@/lib/constants/scanner";
import { useCollectionCardSearchLanguage } from "@/features/cards/api/use-collection-card-search-language";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useFinishPricesText } from "@/hooks/use-finish-prices-text";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";
import type { CardCorrectionSearchProps } from "@/lib/interfaces/cards";
import { absoluteUrl } from "@/lib/url";
import {
  CARD_LANGUAGES,
  CARD_SEARCH_ALL_LANGUAGES,
  cardSearchResultKey,
  cardSearchResultLabel,
  cardSearchScopeAllowsAllLanguages,
  DEFAULT_CARD_LANGUAGE,
  CATALOG_SEARCH_MIN_QUERY_LENGTH,
} from "@magic-vault/shared";

export function CardCorrectionSearch({
  scope,
  defaultLanguage = DEFAULT_CARD_LANGUAGE,
  initialQuery,
  inline = false,
  disabled = false,
  onSelect,
}: CardCorrectionSearchProps) {
  const { t } = useTranslation();
  const finishPricesText = useFinishPricesText();
  const [query, setQuery] = useState(initialQuery);
  const collectionLanguage = useCollectionCardSearchLanguage("collectionGuid" in scope ? scope.collectionGuid : null);
  const [chosenLanguage, setLanguage] = useState<string | null>(null);
  const allowsAllLanguages = cardSearchScopeAllowsAllLanguages(scope);
  const language = chosenLanguage ?? (allowsAllLanguages ? collectionLanguage : defaultLanguage);
  const [openPicker, setOpenPicker] = useState<"language" | "set" | null>(null);
  const [setCode, setSetCode] = useState<string | null>(null);
  const debounced = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const search = useInfiniteQuery(cardSearchQueryOptions(debounced, scope, language, setCode));
  const cardSets = useQuery(cardSearchSetsQueryOptions(scope, debounced, language));
  const sets = cardSets.data ?? [];
  const selectedSetName = setCode ? (sets.find((set) => set.code === setCode)?.name ?? setCode.toUpperCase()) : null;
  const languageLabel = (value: string) =>
    value === CARD_SEARCH_ALL_LANGUAGES ? t("cardDetail.allLanguages") : (LANGUAGE_LABELS[value] ?? value);
  const results = useMemo(() => search.data?.pages.flatMap((page) => page.cards) ?? [], [search.data]);
  const tooShort = debounced.length < CATALOG_SEARCH_MIN_QUERY_LENGTH;

  return (
    <View style={{ gap: SPACING.md }}>
      <SearchInput
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          setSetCode(null);
        }}
        placeholder={t("cardDetail.searchPlaceholder")}
        accessibilityLabel={t("cardDetail.searchPlaceholder")}
      />
      {inline && tooShort ? null : (
        <ListGroup>
          <ListRow
            icon="language"
            title={t("cardDetail.language")}
            value={languageLabel(language)}
            onPress={() => setOpenPicker("language")}
          />
          {!tooShort && (sets.length > 1 || setCode) ? (
            <ListRow
              icon="collections"
              title={t("cardDetail.set")}
              value={selectedSetName ?? t("cardDetail.allSets")}
              onPress={() => setOpenPicker("set")}
            />
          ) : null}
        </ListGroup>
      )}
      {inline && tooShort ? null : tooShort ? (
        <AppText tone="secondary" style={{ textAlign: "center", paddingVertical: SPACING.xl }}>
          {t("cardDetail.startTyping")}
        </AppText>
      ) : search.isPending ? (
        <ListSkeleton rows={4} leading="thumbnail" hasSubtitle />
      ) : results.length === 0 ? (
        <EmptyState icon="search" title={t("cardDetail.noCardsFound")} />
      ) : (
        <>
          <ListGroup>
            {results.map((card) => {
              const prices = finishPricesText(card);
              return (
                <CardRow
                  key={cardSearchResultKey(card)}
                  name={card.name}
                  subtitle={`${card.setName} · ${cardSearchResultLabel(card)}`}
                  imageUrl={absoluteUrl(card.image?.small ?? card.image?.normal)}
                  price={prices.regular}
                  foilPrice={prices.foil}
                  onPress={disabled ? undefined : () => onSelect(card)}
                />
              );
            })}
          </ListGroup>
          {search.hasNextPage ? (
            <Button
              variant="secondary"
              label={t("cardDetail.loadMore")}
              loading={search.isFetchingNextPage}
              onPress={() => void search.fetchNextPage()}
            />
          ) : null}
        </>
      )}
      <OptionSheet
        visible={openPicker === "language"}
        title={t("cardDetail.language")}
        options={[...(allowsAllLanguages ? [CARD_SEARCH_ALL_LANGUAGES] : []), ...CARD_LANGUAGES].map((value) => ({ value, label: languageLabel(value) }))}
        selected={[language]}
        onSelect={(value) => {
          setLanguage(value);
          setSetCode(null);
          setOpenPicker(null);
        }}
        onClose={() => setOpenPicker(null)}
      />
      <OptionSheet
        visible={openPicker === "set"}
        title={t("cardDetail.set")}
        searchPlaceholder={t("cardDetail.searchSets")}
        maxVisibleOptions={CARD_SET_PICKER_LIMIT}
        options={[
          { value: ANY_SET_OPTION, label: t("cardDetail.allSets") },
          ...sets.map((set) => ({
            value: set.code,
            label: set.name || set.code.toUpperCase(),
            badge: t("collection.cardsCount", { count: set.cardCount }),
          })),
        ]}
        selected={[setCode ?? ANY_SET_OPTION]}
        onSelect={(value) => {
          setSetCode(value === ANY_SET_OPTION ? null : value);
          setOpenPicker(null);
        }}
        onClose={() => setOpenPicker(null)}
      />
    </View>
  );
}
