import {
  conditionRequestFields,
  CARD_LANGUAGES,
  CATALOG_SEARCH_MIN_QUERY_LENGTH,
  LANGUAGE_LABELS,
  cardSearchResultKey,
  cardSearchResultLabel,
  matchesQuickAddCollectorNumber,
  parseQuickAddLine,
  type PlayingCard,
} from "@magic-vault/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardRow } from "@/components/cards/card-row";
import { AppText } from "@/components/ui/app-text";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { SwitchRow } from "@/components/ui/switch-row";
import { cardSearchQueryOptions } from "@/features/cards/api/card-search";
import { useCollectionCardSearchLanguage } from "@/features/cards/api/use-collection-card-search-language";
import { useQuickAddCards } from "@/features/cards/api/use-quick-add-cards";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { QuickAddLog } from "@/features/cards/components/quick-add-log";
import { readQuickAddPreferences, saveQuickAddPreferences } from "@/features/cards/lib/quick-add-preferences";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { billingQueryOptions } from "@/features/org/api/billing";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useFinishPricesText } from "@/hooks/use-finish-prices-text";
import { useActiveOrgId } from "@/hooks/use-org";
import { QUICK_ADD_NO_LOCATION } from "@/lib/constants/cards";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";
import type { QuickAddPicker, QuickAddPreferences, QuickAddScreenParams } from "@/lib/interfaces/cards";
import { absoluteUrl } from "@/lib/url";

export default function QuickAddScreen() {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const params = useLocalSearchParams<QuickAddScreenParams>();
  const addsToIntakeLot = params.addsToIntakeLot === "1";
  const finishPricesText = useFinishPricesText();
  const collectionsQuery = useQuery(collectionsQueryOptions(orgId));
  const billing = useQuery(billingQueryOptions(orgId));
  const canUseStorage = !addsToIntakeLot && !!billing.data && billing.data.storage !== false;
  const locations = useQuery(storageLocationsQueryOptions(orgId, canUseStorage)).data ?? [];
  const collections = (collectionsQuery.data ?? []).filter((candidate) => !candidate.sortsByGame);
  const [preferences, setPreferences] = useState<QuickAddPreferences>(() => {
    const stored = readQuickAddPreferences();
    return {
      ...stored,
      collectionGuid: params.collectionGuid ?? stored.collectionGuid,
      locationGuid: params.locationGuid ?? (params.collectionGuid ? null : stored.locationGuid),
    };
  });
  const changePreferences = (changes: Partial<QuickAddPreferences>) => {
    const next = { ...preferences, ...changes };
    setPreferences(next);
    const stored = readQuickAddPreferences();
    saveQuickAddPreferences(
      addsToIntakeLot
        ? { ...next, collectionGuid: stored.collectionGuid, locationGuid: stored.locationGuid }
        : next,
    );
  };
  const [chosenLanguage, setChosenLanguage] = useState<string | null>(null);
  const [picker, setPicker] = useState<QuickAddPicker | null>(null);
  const collection =
    collections.find((candidate) => candidate.guid === preferences.collectionGuid) ??
    collections.find((candidate) => candidate.isActive) ??
    collections[0];
  const location = locations.find((candidate) => candidate.guid === preferences.locationGuid);
  const collectionLanguage = useCollectionCardSearchLanguage(collection?.guid);
  const language = chosenLanguage ?? collectionLanguage;

  const [line, setLine] = useState("");
  const addsTopResultWhenSearchSettles = useRef(false);
  const debouncedLine = useDebouncedValue(line, SEARCH_DEBOUNCE_MS);
  const searchedLine = parseQuickAddLine(debouncedLine);
  const typedLine = parseQuickAddLine(line);
  const addsFoil = typedLine.isFoil || preferences.isFoil;
  const isSearchable = searchedLine.cardName.length >= CATALOG_SEARCH_MIN_QUERY_LENGTH;
  const search = useInfiniteQuery({
    ...cardSearchQueryOptions(
      searchedLine.cardName,
      { collectionGuid: collection?.guid ?? "" },
      language,
      searchedLine.setCode ?? null,
    ),
    enabled: isSearchable && !!collection,
  });
  const results = useMemo(() => search.data?.pages.flatMap((page) => page.cards) ?? [], [search.data]);
  const matchingResults = results.filter((card) => matchesQuickAddCollectorNumber(card, searchedLine.collectorNumber));
  const searchHasSettled = debouncedLine === line && !search.isFetching;
  const { entries, addCards, undoEntry } = useQuickAddCards();
  const conditionGrades = useConditionGrades();

  const addResult = (card: PlayingCard) => {
    if (!collection) return;
    addsTopResultWhenSearchSettles.current = false;
    void addCards({
      collectionGuid: collection.guid,
      locationGuid: location?.guid,
      card,
      quantity: typedLine.quantity,
      isFoil: addsFoil,
      ...conditionRequestFields({
        condition: preferences.condition,
        cardmarketCondition: conditionGrades.scale === "cardmarket" ? preferences.cardmarketCondition : null,
      }),
    });
    setLine("");
  };
  const submitLine = () => {
    if (typedLine.cardName.length < CATALOG_SEARCH_MIN_QUERY_LENGTH) return;
    if (!searchHasSettled) addsTopResultWhenSearchSettles.current = true;
    else if (matchingResults[0]) addResult(matchingResults[0]);
  };
  useEffect(() => {
    if (!addsTopResultWhenSearchSettles.current || !searchHasSettled) return;
    addsTopResultWhenSearchSettles.current = false;
    if (matchingResults[0]) addResult(matchingResults[0]);
  });

  const header = (
    <PageHeader
      title={t("quickAdd.title")}
      subtitle={t(addsToIntakeLot ? "quickAdd.intakeDescription" : "quickAdd.description")}
      onBack={() => router.back()}
    />
  );
  if (collectionsQuery.isPending) {
    return (
      <Screen header={header}>
        <ListSkeleton rows={5} />
      </Screen>
    );
  }
  if (collectionsQuery.isError && !collectionsQuery.data) {
    return (
      <Screen header={header}>
        <QueryErrorState
          error={collectionsQuery.error}
          onRetry={() => void collectionsQuery.refetch()}
          isRetrying={collectionsQuery.isFetching}
        />
      </Screen>
    );
  }
  if (!collection) {
    return (
      <Screen header={header}>
        <EmptyState icon="collections" title={t("quickAdd.noCollections")} />
      </Screen>
    );
  }

  const conditionGrade = conditionGrades.gradeOf({
    condition: preferences.condition,
    cardmarketCondition: preferences.cardmarketCondition,
  });
  const conditionLabel = conditionGrades.labelOfGrade(conditionGrade);
  const resultsContent = !isSearchable ? (
    <AppText tone="secondary" style={{ textAlign: "center", paddingVertical: SPACING.xl }}>
      {t("cardDetail.startTyping")}
    </AppText>
  ) : search.isError ? (
    <QueryErrorState error={search.error} onRetry={() => void search.refetch()} isRetrying={search.isFetching} />
  ) : search.isPending ? (
    <ListSkeleton rows={4} leading="thumbnail" hasSubtitle />
  ) : matchingResults.length === 0 ? (
    <EmptyState
      icon="search"
      title={
        searchedLine.collectorNumber && results.length > 0
          ? t("quickAdd.noCollectorNumberMatch", { number: searchedLine.collectorNumber })
          : t("cardDetail.noCardsFound")
      }
    />
  ) : (
    <ListGroup>
      {matchingResults.map((card) => {
        const prices = finishPricesText(card);
        return (
          <CardRow
            key={cardSearchResultKey(card)}
            name={card.name}
            subtitle={`${card.setName} · ${cardSearchResultLabel(card)}`}
            imageUrl={absoluteUrl(card.image?.small ?? card.image?.normal)}
            price={prices.regular}
            foilPrice={prices.foil}
            onPress={() => addResult(card)}
          />
        );
      })}
    </ListGroup>
  );

  return (
    <Screen header={header}>
      <View style={{ gap: SPACING.sm }}>
        <SearchInput
          value={line}
          onChangeText={(text) => {
            addsTopResultWhenSearchSettles.current = false;
            setLine(text);
          }}
          placeholder={t("quickAdd.placeholder")}
          accessibilityLabel={t("quickAdd.searchLabel")}
          onSubmit={submitLine}
          keepsKeyboardOpenOnSubmit
        />
        <AppText size="xs" tone="secondary">
          {line
            ? [
                `${typedLine.quantity}x`,
                collection.name,
                location?.name,
                conditionLabel,
                addsFoil ? t("quickAdd.foil") : null,
              ]
                .filter(Boolean)
                .join(" · ")
            : t("quickAdd.syntaxHint")}
        </AppText>
      </View>
      {line ? (
        resultsContent
      ) : (
        <>
          {entries.length > 0 ? <QuickAddLog entries={entries} onUndo={(entry) => void undoEntry(entry)} /> : null}
          <ListGroup>
            {addsToIntakeLot ? null : (
              <ListRow
                icon="collections"
                title={t("quickAdd.collection")}
                value={collection.name}
                onPress={() => setPicker("collection")}
              />
            )}
            {canUseStorage && locations.length > 0 ? (
              <ListRow
                icon="storage"
                title={t("quickAdd.location")}
                value={location?.name ?? t("quickAdd.noLocation")}
                onPress={() => setPicker("location")}
              />
            ) : null}
            <ListRow
              icon="condition"
              title={t("quickAdd.condition")}
              value={conditionLabel}
              onPress={() => setPicker("condition")}
            />
            <ListRow
              icon="language"
              title={t("cardDetail.language")}
              value={LANGUAGE_LABELS[language] ?? language}
              onPress={() => setPicker("language")}
            />
            <SwitchRow
              isListGroupRow
              title={t("quickAdd.foil")}
              value={preferences.isFoil}
              onValueChange={(isFoil) => changePreferences({ isFoil })}
            />
          </ListGroup>
          {entries.length === 0 ? (
            <AppText size="sm" tone="secondary">
              {t("quickAdd.logEmpty")}
            </AppText>
          ) : null}
        </>
      )}
      <OptionSheet
        visible={picker === "collection"}
        title={t("quickAdd.collection")}
        options={collections.map(({ guid, name }) => ({ value: guid, label: name }))}
        selected={[collection.guid]}
        onSelect={(collectionGuid) => {
          setPicker(null);
          setChosenLanguage(null);
          changePreferences({ collectionGuid });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "location"}
        title={t("quickAdd.location")}
        options={[
          { value: QUICK_ADD_NO_LOCATION, label: t("quickAdd.noLocation") },
          ...locations.map(({ guid, name }) => ({ value: guid, label: name })),
        ]}
        selected={[location?.guid ?? QUICK_ADD_NO_LOCATION]}
        onSelect={(value) => {
          setPicker(null);
          changePreferences({ locationGuid: value === QUICK_ADD_NO_LOCATION ? null : value });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "condition"}
        title={t("quickAdd.condition")}
        options={conditionGrades.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
        selected={[conditionGrade]}
        onSelect={(value) => {
          setPicker(null);
          const fields = conditionGrades.fieldsOfGrade(value);
          if (fields) changePreferences(fields);
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "language"}
        title={t("cardDetail.language")}
        options={CARD_LANGUAGES.map((value) => ({ value, label: LANGUAGE_LABELS[value] ?? value }))}
        selected={[language]}
        onSelect={(value) => {
          setPicker(null);
          setChosenLanguage(value);
        }}
        onClose={() => setPicker(null)}
      />
    </Screen>
  );
}
