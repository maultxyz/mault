import type { AccuracyCheckDetail, AccuracySampleResult } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Platform, View } from "react-native";
import { CardArt } from "@/components/cards/card-art";
import { ScanPhoto } from "@/components/cards/scan-photo";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PageHeader } from "@/components/ui/page-header";
import { Pill } from "@/components/ui/pill";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { useToast } from "@/components/ui/toast-provider";
import {
  accuracyCheckQueryKey,
  accuracyCheckQueryOptions,
  completeAccuracyCheck,
  recordAccuracySample,
} from "@/features/business/api/accuracy";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { AccuracyVerdictButton } from "@/features/business/components/accuracy-verdict-button";
import { SpotCheckSkeleton } from "@/features/business/components/accuracy-skeletons";
import { formatAccuracyPercent, formatAccuracyRange } from "@/features/business/lib/accuracy-format";
import { useActiveOrgId } from "@/hooks/use-org";
import { ACCURACY_STATUS_TONES, BUSINESS_ACCURACY_QUERY_KEY } from "@/lib/constants/business";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";

export default function SpotCheckScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const access = useQuery(businessAccessQueryOptions(useActiveOrgId()));
  const checkQuery = useQuery(accuracyCheckQueryOptions(guid));
  const check = checkQuery.data;
  const [index, setIndex] = useState<number | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: BUSINESS_ACCURACY_QUERY_KEY });

  const announce = (message: string) => AccessibilityInfo.announceForAccessibility(message);
  const positionText = (position: number, total: number) =>
    t("business.accuracy.position", { current: position + 1, total });
  const goTo = (next: number, total: number) => {
    setIndex(next);
    if (Platform.OS === "ios") announce(positionText(next, total));
  };

  const record = useMutation({
    mutationKey: accuracyCheckQueryKey(guid),
    mutationFn: ({ scanId, result }: { scanId: string; result: AccuracySampleResult }) =>
      recordAccuracySample(guid, { scanId, result }),
    onMutate: async ({ scanId, result }) => {
      await queryClient.cancelQueries({ queryKey: accuracyCheckQueryKey(guid) });
      const previous = queryClient.getQueryData<AccuracyCheckDetail>(accuracyCheckQueryKey(guid));
      if (previous) {
        const samples = previous.samples.map((sample) => (sample.scanId === scanId ? { ...sample, result } : sample));
        queryClient.setQueryData<AccuracyCheckDetail>(accuracyCheckQueryKey(guid), {
          ...previous,
          samples,
          checked: samples.filter((sample) => sample.result !== null).length,
          incorrect: samples.filter((sample) => sample.result === "incorrect").length,
        });
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(accuracyCheckQueryKey(guid), context.previous);
      const message = error instanceof Error ? error.message : t("business.accuracy.saveFailed");
      showToast({ message, tone: "destructive" });
      announce(message);
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: accuracyCheckQueryKey(guid) }) === 1) void refresh();
    },
  });

  const finish = useMutation({
    mutationFn: () => completeAccuracyCheck(guid),
    onSuccess: () => {
      const message = t("business.accuracy.finished");
      showToast({ message, tone: "success" });
      announce(message);
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : t("business.actionFailed");
      showToast({ message, tone: "destructive" });
      announce(message);
    },
    onSettled: () => void refresh(),
  });

  if (!check) {
    return (
      <Screen header={<PageHeader title={t("business.views.accuracy")} onBack={() => router.back()} />}>
        {checkQuery.isError ? (
          <QueryErrorState
            title={t("business.accuracy.checkLoadFailed")}
            error={checkQuery.error}
            onRetry={() => void checkQuery.refetch()}
            isRetrying={checkQuery.isFetching}
          />
        ) : (
          <SpotCheckSkeleton />
        )}
      </Screen>
    );
  }

  const total = check.samples.length;
  const firstOpen = check.samples.findIndex((sample) => sample.result === null);
  const current = Math.max(0, Math.min(index ?? (firstOpen === -1 ? 0 : firstOpen), total - 1));
  const sample = check.samples[current];
  const isOpen = check.status === "open";
  const canRecord = isOpen && !!access.data?.canRunSpotChecks;
  const wrong = check.samples.filter((entry) => entry.result === "incorrect");

  const markSample = (result: AccuracySampleResult) => {
    if (!sample) return;
    record.mutate({ scanId: sample.scanId, result });
    if (current < total - 1) goTo(current + 1, total);
  };

  const printing = sample?.card
    ? [
        `${sample.card.set.toUpperCase()}${sample.card.collectorNumber ? ` #${sample.card.collectorNumber}` : ""}`,
        sample.condition,
        sample.isFoil ? t("cards.foil") : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  return (
    <Screen
      onRefresh={refresh}
      header={
        <PageHeader
          title={t("business.accuracy.checkTitle", { name: check.collectionName })}
          onBack={() => router.back()}
        />
      }
      footer={
        canRecord && sample?.card ? (
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <AccuracyVerdictButton
              label={t("business.accuracy.markWrong")}
              icon="close"
              isWrongVerdict
              selected={sample.result === "incorrect"}
              disabled={finish.isPending}
              onPress={() => markSample("incorrect")}
            />
            <AccuracyVerdictButton
              label={t("business.accuracy.markCorrect")}
              icon="check"
              isWrongVerdict={false}
              selected={sample.result === "correct"}
              disabled={finish.isPending}
              onPress={() => markSample("correct")}
            />
          </View>
        ) : undefined
      }
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.sm }}>
        <Pill label={t(`business.accuracy.status.${check.status}`)} tone={ACCURACY_STATUS_TONES[check.status]} />
        {canRecord ? (
          <Button
            size="sm"
            variant="secondary"
            icon="flag"
            label={t("business.accuracy.finish")}
            loading={finish.isPending}
            disabled={check.checked === 0 || record.isPending}
            onPress={() => finish.mutate()}
          />
        ) : null}
      </View>
      <StatGroup heading={t("business.accuracy.progress")}>
        <StatTile label={t("business.accuracy.checked")} value={`${check.checked}/${check.sampleSize}`} />
        <StatTile label={t("business.accuracy.wrong")} value={String(check.incorrect)} />
        <StatTile
          label={t("business.accuracy.estimate")}
          value={formatAccuracyPercent(check.estimate?.accuracy, locale)}
        />
        <StatTile label={t("business.accuracy.range")} value={formatAccuracyRange(check.estimate, locale)} />
      </StatGroup>
      {sample ? (
        <View style={{ gap: SPACING.md }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <IconButton
              icon="arrowLeft"
              accessibilityLabel={t("business.accuracy.previous")}
              disabled={current === 0}
              onPress={() => goTo(current - 1, total)}
            />
            <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
              {positionText(current, total)}
            </AppText>
            <IconButton
              icon="arrowRight"
              accessibilityLabel={t("business.accuracy.next")}
              disabled={current >= total - 1}
              onPress={() => goTo(current + 1, total)}
            />
          </View>
          <View style={{ flexDirection: "row", gap: SPACING.md }}>
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <AppText size="xs" tone="secondary">
                {t("business.accuracy.scanned")}
              </AppText>
              {sample.capturedImageUrl ? (
                <ScanPhoto imageUrl={sample.capturedImageUrl} accessibilityLabel={t("business.accuracy.scanned")} />
              ) : (
                <View style={{ width: "100%", aspectRatio: CARD_ASPECT_RATIO }} />
              )}
            </View>
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <AppText size="xs" tone="secondary">
                {t("business.accuracy.matched")}
              </AppText>
              <CardArt
                imageUrl={sample.card?.image?.normal ?? null}
                accessible={!!sample.card}
                accessibilityLabel={sample.card?.name}
                contentFit="cover"
                style={{ width: "100%", aspectRatio: CARD_ASPECT_RATIO }}
              />
            </View>
          </View>
          {sample.card ? (
            <View style={{ gap: SPACING.xs }}>
              <AppText size="base" weight="semibold">
                {sample.card.name}
              </AppText>
              <AppText size="sm" tone="secondary">
                {printing}
              </AppText>
            </View>
          ) : (
            <AppText size="sm" tone="secondary">
              {t("business.accuracy.cardGone")}
            </AppText>
          )}
        </View>
      ) : null}
      {wrong.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.accuracy.wrongList")} />
          <ListGroup>
            {wrong.map((entry) => (
              <ListRow
                key={entry.scanId}
                title={entry.card?.name ?? t("business.accuracy.cardGone")}
                value={t("business.accuracy.fix")}
                accessibilityHint={t("business.accuracy.fixHint")}
                disabled={!entry.card}
                onPress={() =>
                  router.push({ pathname: "/card/[scanId]", params: { scanId: entry.scanId, guid: check.collectionGuid } })
                }
              />
            ))}
          </ListGroup>
        </View>
      ) : null}
    </Screen>
  );
}
