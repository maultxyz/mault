import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DEFAULT_CARD_LANGUAGE } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { randomSampleCards } from "@/features/cards/api/card-search";
import { CardCorrectionSearch } from "@/features/cards/components/card-correction-search";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { SortTestResult } from "@/features/rules/components/sort-test-result";
import { RANDOM_SORT_TEST_CARD_COUNT } from "@/lib/constants/rules";
import type { SortTestSubject } from "@/lib/interfaces/rules";

export default function SortTestScreen() {
  const { t } = useTranslation();
  const data = useRulesData();
  const { collection, activeSet, bins, binFieldDefinitions } = data;
  const [subject, setSubject] = useState<SortTestSubject | null>(null);
  const gameKey = collection?.game?.key;
  const draw = useMutation({
    mutationFn: () =>
      randomSampleCards(gameKey ?? "", collection?.lang ?? DEFAULT_CARD_LANGUAGE, RANDOM_SORT_TEST_CARD_COUNT),
    onSuccess: ([card]) => setSubject(card ? { card, isFoil: false } : null),
  });
  const hasNoSyncedCards = draw.isSuccess && draw.data.length === 0;

  return (
    <Screen
      header={
        <PageHeader title={t("rules.sortTest.title")} subtitle={activeSet?.name} onBack={() => router.back()} />
      }
      footer={
        gameKey && activeSet ? (
          <>
            {subject ? (
              <Button
                variant="secondary"
                icon="search"
                label={t("rules.sortTest.searchAgain")}
                onPress={() => {
                  draw.reset();
                  setSubject(null);
                }}
              />
            ) : null}
            <Button
              icon="shuffle"
              label={t("rules.sortTest.randomCard")}
              loading={draw.isPending}
              onPress={() => draw.mutate()}
            />
          </>
        ) : undefined
      }
    >
      {data.isPending ? (
        <ListSkeleton rows={3} hasSubtitle />
      ) : data.isError && !activeSet ? (
        <QueryErrorState
          title={t("rules.loadFailed")}
          onRetry={() => void data.refetch()}
          isRetrying={data.isRefetching}
        />
      ) : !collection || !gameKey ? (
        <EmptyState icon="rules" title={t("rules.noGameTitle")} description={t("rules.noGameDescription")} />
      ) : !activeSet ? (
        <EmptyState icon="rules" title={t("rules.noPresetsTitle")} description={t("rules.noPresetsDescription")} />
      ) : (
        <>
          <AppText size="sm" tone="secondary">
            {t("rules.sortTest.searchDescription", { name: activeSet.name })}
          </AppText>
          {draw.isError ? (
            <Callout tone="destructive" title={t("rules.sortTest.loadFailed")} error={draw.error} />
          ) : null}
          {hasNoSyncedCards ? (
            <Callout
              tone="info"
              title={t("rules.sortTest.noCardsTitle")}
              description={t("rules.sortTest.noCardsDescription")}
            />
          ) : null}
          {subject ? (
            <SortTestResult
              key={subject.card.id}
              subject={subject}
              bins={bins}
              binSet={activeSet}
              fieldDefinitions={binFieldDefinitions}
              collectionGuid={collection.guid}
            />
          ) : (
            <>
              <SectionHeader title={t("rules.sortTest.choose")} />
              <CardCorrectionSearch
                scope={{ collectionGuid: collection.guid }}
                initialQuery=""
                onSelect={(card) => {
                  draw.reset();
                  setSubject({ card, isFoil: false });
                }}
              />
            </>
          )}
        </>
      )}
    </Screen>
  );
}
