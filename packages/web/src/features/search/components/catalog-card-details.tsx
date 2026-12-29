import { Callout } from "@/components/callout";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CardDetailArt } from "@/features/cards/components/card-detail-art";
import { CardDetailBodySkeleton } from "@/features/cards/components/card-detail-panel-skeleton";
import { CardPricesSection, CardRulesSection } from "@/features/cards/components/card-detail-sections";
import { CardDetailTitle } from "@/features/cards/components/card-detail-title";
import { CardDetailTopBarTitle } from "@/features/cards/components/card-detail-top-bar-title";
import { CardPrintingsSection } from "@/features/cards/components/card-printings-section";
import { useCollections } from "@/features/collections/api/use-collections";
import { catalogCardQueryOptions, rememberCatalogCard } from "@/features/search/api/global-search";
import { useAddCatalogCard } from "@/features/search/api/use-add-catalog-card";
import { useCatalogGames } from "@/features/search/api/use-catalog-games";
import { usePriceSource } from "@/hooks/use-price-source";
import { useScrolledPast } from "@/hooks/use-scrolled-past";
import { CardDetailOverlayContext } from "@/lib/card-detail-overlay-context";
import {
  CARD_DETAIL_ACTION_BAR_CLASS,
  CARD_DETAIL_ACTION_ROW_CLASS,
  CARD_DETAIL_BODY_COLUMNS_CLASS,
  CARD_DETAIL_IMAGE_WIDTH_CLASS,
  CARD_DETAIL_IMAGES_CLASS,
  CARD_DETAIL_OVERLAY_IMAGES_CLASS,
  CARD_DETAIL_SCROLL_CLASS,
  CARD_DETAIL_SECTIONS_CLASS,
} from "@/lib/constants/cards";
import { collectionViewPath } from "@/lib/constants/collections";
import type { CatalogCardDetailsProps } from "@/lib/interfaces/search";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { savedCardFinish, type Collection, type PlayingCard } from "@magic-vault/shared";
import { IconInfoCircle, IconPlus } from "@tabler/icons-react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function CatalogCardDetails({
  gameKey,
  listedCardId,
  selectedCardId,
  onSelectPrinting,
  titleTag,
  renderTopBar,
}: CatalogCardDetailsProps) {
  const { t } = useTranslation(["search", "common"]);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isInOverlay = useContext(CardDetailOverlayContext);
  const { collections, activeCollection, isLoading: collectionsLoading } = useCollections();
  const { priceOf } = usePriceSource();
  const addCard = useAddCatalogCard();
  const [pickedCollectionGuid, setPickedCollectionGuid] = useState<string | null>(null);
  const { catalogGames, isLoading: catalogGamesLoading } = useCatalogGames();
  const game = catalogGames.find((entry) => entry.gameKey === gameKey) ?? null;
  const cardQuery = useQuery({ ...catalogCardQueryOptions(game, selectedCardId), placeholderData: keepPreviousData });
  const card = cardQuery.data;
  const targets = collections.filter((collection) => collection.game?.key === gameKey);
  const defaultTarget = targets.find((collection) => collection.guid === activeCollection?.guid) ?? targets[0] ?? null;
  const target = targets.find((collection) => collection.guid === pickedCollectionGuid) ?? defaultTarget;
  const unknownGame = !game && !catalogGamesLoading;
  const title = card?.name ?? t("catalogCard.title");
  const [titleElement, setTitleElement] = useState<HTMLDivElement | null>(null);
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(null);
  const isTitleScrolledPast = useScrolledPast(titleElement, scrollElement);
  const topBarTitle = isTitleScrolledPast && card && (
    <CardDetailTopBarTitle
      card={card}
      name={card.name}
      price={priceOf(card, { ...savedCardFinish(card), stamp: null })}
    />
  );

  const selectPrinting = (printing: PlayingCard) => {
    if (printing.id === selectedCardId) return;
    rememberCatalogCard(queryClient, gameKey, printing);
    onSelectPrinting(printing);
  };

  const add = (playingCard: PlayingCard, collection: Collection) =>
    addCard.mutate(
      { collectionGuid: collection.guid, card: playingCard },
      {
        onSuccess: () =>
          toast.success(t("catalogCard.added", { name: playingCard.name, collection: collection.name }), {
            action: { label: t("catalogCard.view"), onClick: () => navigate(collectionViewPath(collection.guid)) },
          }),
        onError: () =>
          toast.error(t("catalogCard.addFailed"), {
            action: { label: t("common:a11y.retry"), onClick: () => add(playingCard, collection) },
          }),
      },
    );

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {renderTopBar({ title, hasCard: !!card, isTitleScrolledPast, topBarTitle })}
      <div ref={setScrollElement} className={CARD_DETAIL_SCROLL_CLASS}>
        {cardQuery.isError || unknownGame ? (
          <LoadErrorCallout message={t("catalogCard.loadFailed")} onRetry={() => void cardQuery.refetch()} />
        ) : !card ? (
          <div aria-hidden="true" className="contents">
            <CardDetailBodySkeleton imageCount={1} />
          </div>
        ) : (
          <>
            {targets.length === 0 && !collectionsLoading && (
              <Callout variant="info" icon={IconInfoCircle}>
                {t("catalogCard.noCollection", { game: game?.gameName ?? "" })}
              </Callout>
            )}
            <div ref={setTitleElement}>
              <CardDetailTitle
                name={card.name}
                titleTag={titleTag}
                price={priceOf(card, { ...savedCardFinish(card), stamp: null })}
                typeLine={card.typeLine}
              />
            </div>
            <div className={cn("grid gap-6", CARD_DETAIL_BODY_COLUMNS_CLASS)}>
              <div className={cn(CARD_DETAIL_IMAGES_CLASS, isInOverlay && CARD_DETAIL_OVERLAY_IMAGES_CLASS)}>
                <CardDetailArt card={card} widthClass={CARD_DETAIL_IMAGE_WIDTH_CLASS} />
              </div>
              <div className={CARD_DETAIL_SECTIONS_CLASS}>
                <CardRulesSection card={card} />
                <CardPricesSection card={card} gameKey={gameKey} lang={game?.lang} isFoil={false} />
              </div>
            </div>
            {game && (
              <CardPrintingsSection
                card={card}
                game={game}
                purpose="browse"
                listedCardId={listedCardId}
                onSelectPrinting={selectPrinting}
              />
            )}
          </>
        )}
      </div>
      {card && targets.length > 0 && (
        <div className={CARD_DETAIL_ACTION_BAR_CLASS}>
          <div className={CARD_DETAIL_ACTION_ROW_CLASS}>
            {targets.length > 1 && (
              <Select value={target?.guid ?? null} onValueChange={(value) => setPickedCollectionGuid(value as string)}>
                <SelectTrigger aria-label={t("catalogCard.chooseCollection")} className="w-48">
                  <SelectValue>
                    <PrivateName name={target?.name ?? ""} isPrivate={target?.isPrivate} />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {targets.map((collection) => (
                    <SelectItem key={collection.guid} value={collection.guid}>
                      {collection.name}
                      <PrivateLockIcon isPrivate={collection.isPrivate} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              disabled={!target || addCard.isPending || cardQuery.isPlaceholderData}
              onClick={() => {
                if (target) add(card, target);
              }}
            >
              <IconPlus />
              {target ? t("catalogCard.addTo", { collection: target.name }) : t("catalogCard.add")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
