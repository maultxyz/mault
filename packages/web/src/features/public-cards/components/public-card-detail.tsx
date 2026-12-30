import { useConditionGrades } from "@/hooks/use-condition-scale";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { ReserveCardSection } from "@/features/card-reservations/components/reserve-card-section";
import { CardDetailsList } from "@/features/cards/components/card-details-list";
import { CardPriceDetails } from "@/features/cards/components/card-price-details";
import { DetailSection } from "@/features/cards/components/detail-section";
import {
  isPublicCardsUnavailableError,
  publicCardDetailQueryOptions,
} from "@/features/public-cards/api/public-cards";
import { usePublicCardPrice } from "@/features/public-cards/api/use-public-card-price";
import { PublicCardCopies } from "@/features/public-cards/components/public-card-copies";
import { PublicCardDetailSkeleton } from "@/features/public-cards/components/public-card-detail-skeleton";
import { PublicCardPictures } from "@/features/public-cards/components/public-card-pictures";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useRarityGameKey } from "@/hooks/use-rarity-game-key";
import { useCardReservationsContext } from "@/lib/card-reservations-context";
import type {
  PublicCardDetailContentProps,
  PublicCardDetailViewProps,
} from "@/lib/interfaces/public-cards";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";
import { useTradeOfferContext } from "@/lib/trade-offer-context";
import { cn } from "@/lib/utils";
import { LANGUAGE_LABELS, scanLanguage } from "@magic-vault/shared";
import { IconArrowsExchange, IconCards, IconCheck } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

export function PublicCardDetailView({
  source,
  scanId,
  games = [],
  preview,
  isInOverlay = false,
  copies,
}: PublicCardDetailViewProps) {
  const { t } = useTranslation("cards");
  const { data: detail, isPending, isError, error, refetch } = useQuery({
    ...publicCardDetailQueryOptions(source, scanId),
    placeholderData: preview && { ...preview, scanImageUrl: null, backScanImageUrl: null },
  });

  if (isError) {
    const isUnavailable = isPublicCardsUnavailableError(error);
    return (
      <div role="alert" className="p-4">
        <EmptyState
          icon={IconCards}
          title={t(isUnavailable ? "publicBrowse.cardLoadFailed" : "publicBrowse.cardNotFound")}
          action={
            isUnavailable && (
              <Button variant="outline" onClick={() => void refetch()}>
                {t("common:a11y.retry")}
              </Button>
            )
          }
        />
      </div>
    );
  }
  if (isPending) {
    return (
      <div className="p-4">
        <PublicCardDetailSkeleton />
      </div>
    );
  }
  return (
    <PublicCardDetailContent
      key={scanId}
      source={source}
      detail={detail}
      games={games}
      isInOverlay={isInOverlay}
      copies={copies}
    />
  );
}

function PublicCardDetailContent({
  source,
  detail,
  games,
  isInOverlay,
  copies,
}: PublicCardDetailContentProps) {
  const { t } = useTranslation("cards");
  const conditionGrades = useConditionGrades();
  const isMobile = useIsMobile();
  const pageRarityGameKey = useRarityGameKey();
  const tradeOffer = useTradeOfferContext();
  const reservations = useCardReservationsContext();
  const { formattedPrice } = usePublicCardPrice(detail);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!isInOverlay) headingRef.current?.focus();
  }, [isInOverlay]);

  const { card } = detail;
  const language = scanLanguage(detail);
  const isWanted = tradeOffer?.isWanted(detail.scanId) ?? false;
  const gameName =
    games.length > 1 ? games.find((game) => game.key === detail.gameKey)?.name : undefined;
  const copyFacts = [
    {
      label: t("condition.label"),
      value: conditionGrades.labelOf(detail),
    },
    { label: t("foil"), value: detail.isFoil ? (detail.foilType ?? t("foil")) : t("foilNone") },
    { label: t("stamp"), value: detail.stamp },
    { label: t("language"), value: LANGUAGE_LABELS[language] ?? language },
    { label: t("publicBrowse.gameFilter"), value: gameName },
  ].filter((fact): fact is { label: string; value: string } => !!fact.value);
  const CardHeading = isInOverlay ? "h2" : "h1";

  const action = tradeOffer ? (
    <Button
      size="lg"
      variant={isWanted ? "outline-selected" : "default"}
      className="max-md:w-full md:self-start"
      aria-pressed={isWanted}
      onClick={() => tradeOffer.toggleWanted(detail)}
    >
      {isWanted ? <IconCheck /> : <IconArrowsExchange />}
      {isWanted ? t("tradeOffers.inTradeOffer") : t("tradeOffers.addToTradeOffer")}
    </Button>
  ) : reservations ? (
    <ReserveCardSection entry={detail} />
  ) : null;
  const pinsAction = isMobile && isInOverlay && action !== null;

  return (
    <>
      <div className="@container p-4">
        <div className="mx-auto grid max-w-5xl gap-5 @xl:grid-cols-[15rem_minmax(0,1fr)] @4xl:grid-cols-[20rem_minmax(0,1fr)] @4xl:gap-8">
          <div className="w-full @max-xl:mx-auto @max-xl:max-w-60">
            <PublicCardPictures source={source} detail={detail} />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-col gap-1">
              <CardHeading
                ref={headingRef}
                tabIndex={-1}
                className="font-heading text-xl leading-tight font-bold tracking-tight text-balance outline-none"
              >
                {card.name}
              </CardHeading>
              {card.typeLine && <p className="text-sm text-foreground/70">{card.typeLine}</p>}
              {formattedPrice && (
                <p className="mt-1 text-2xl font-semibold tabular-nums">{formattedPrice}</p>
              )}
            </div>
            {!pinsAction && action}
            <dl
              className={cn(
                "grid grid-cols-2 gap-px overflow-hidden rounded-card border bg-border",
                copyFacts.length % 2 === 1 && "[&>*:last-child]:col-span-2",
              )}
            >
              {copyFacts.map((fact) => (
                <div key={fact.label} className="flex min-w-0 flex-col bg-card px-3 py-2">
                  <dt className="text-xs text-foreground/70">{fact.label}</dt>
                  <dd className="text-control font-medium">{fact.value}</dd>
                </div>
              ))}
            </dl>
            {copies && (
              <PublicCardCopies
                source={source}
                entry={detail}
                showsPrices={copies.showsPrices}
                onOpenCard={copies.onOpenCard}
                onShowAll={copies.onShowAll}
              />
            )}
            <DetailSection headingLevel={isInOverlay ? "h3" : "h2"} title={t("cardDetailPanel.details")}>
              <div className="flex flex-col gap-3">
                <RarityGameKeyContext value={detail.gameKey ?? pageRarityGameKey}>
                  <CardDetailsList card={card} showsName={false} />
                </RarityGameKeyContext>
                {card.text && (
                  <p className="max-w-prose rounded-lg bg-foreground/6 p-3 text-sm leading-relaxed whitespace-pre-line">
                    {card.text}
                  </p>
                )}
              </div>
            </DetailSection>
            {formattedPrice && detail.sellPrice === undefined && (
              <DetailSection headingLevel={isInOverlay ? "h3" : "h2"} title={t("cardDetailPanel.prices")}>
                <CardPriceDetails
                  card={card}
                  isFoil={detail.isFoil}
                  foilType={detail.foilType}
                  stamp={detail.stamp}
                  condition={detail.condition}
                />
              </DetailSection>
            )}
          </div>
        </div>
      </div>
      {pinsAction && (
        <div className="sticky bottom-0 z-10 mt-auto border-t bg-popover px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {action}
        </div>
      )}
    </>
  );
}
