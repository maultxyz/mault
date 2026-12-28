import { copyConditionLanguageLabel, formatPriceInCurrency } from "@magic-vault/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SectionHeader } from "@/components/ui/section-header";
import { intakeGoneCardsQueryOptions } from "@/features/business/api/business";
import { SPACING } from "@/lib/constants/theme";
import type { IntakeGoneCardRowProps, IntakeGoneCardsProps } from "@/lib/interfaces/business";

function IntakeGoneCardRow({ card }: IntakeGoneCardRowProps) {
  const { t, i18n } = useTranslation();
  const { orderGuid } = card;
  const printing = [
    card.setCode?.toUpperCase(),
    card.collectorNumber ? `#${card.collectorNumber}` : null,
    copyConditionLanguageLabel(card),
    card.isFoil ? t("business.picks.walk.foil") : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const whatHappened = [
    t(`business.intake.gone.reasons.${card.reason}`),
    card.soldThrough ? t(`business.sales.channels.${card.soldThrough}`) : null,
    card.goneAt ? new Date(card.goneAt).toLocaleDateString(i18n.language, { dateStyle: "medium" }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <ListRow
      leading={<CardThumbnail imageUrl={card.imageUrl} />}
      title={card.cardName}
      subtitle={`${printing}\n${whatHappened}`}
      subtitleNumberOfLines={2}
      value={
        card.salePrice !== null && card.saleCurrency !== null
          ? formatPriceInCurrency(card.salePrice, card.saleCurrency)
          : undefined
      }
      onPress={
        orderGuid
          ? () => router.push({ pathname: "/business/order/[guid]", params: { guid: orderGuid } })
          : undefined
      }
    />
  );
}

export function IntakeGoneCards({ lotGuid }: IntakeGoneCardsProps) {
  const { t } = useTranslation();
  const goneCards = useInfiniteQuery(intakeGoneCardsQueryOptions(lotGuid));
  const firstPage = goneCards.data?.pages[0];
  if (!firstPage) {
    return goneCards.isError ? (
      <QueryErrorState
        title={t("business.intake.gone.loadFailed")}
        error={goneCards.error}
        onRetry={() => void goneCards.refetch()}
        isRetrying={goneCards.isFetching}
      />
    ) : null;
  }
  const { total, unrecordedCount } = firstPage;
  if (total === 0 && unrecordedCount === 0) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("business.intake.gone.heading", { count: total + unrecordedCount })} />
      {unrecordedCount > 0 ? (
        <AppText size="sm" tone="secondary">
          {t("business.intake.gone.unrecorded", { count: unrecordedCount })}
        </AppText>
      ) : null}
      {total > 0 ? (
        <ListGroup>
          {goneCards.data?.pages
            .flatMap((page) => page.items)
            .map((card) => <IntakeGoneCardRow key={card.key} card={card} />)}
        </ListGroup>
      ) : null}
      {goneCards.hasNextPage ? (
        <Button
          variant="secondary"
          label={t("business.showMore")}
          loading={goneCards.isFetchingNextPage}
          onPress={() => void goneCards.fetchNextPage()}
        />
      ) : null}
    </View>
  );
}
