import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import {
  DEFAULT_CARD_CONDITION,
  lookingForCardKey,
  lookingForCardSubtitle,
  type LookingForCard,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import {
  tradeLinkLookingForOverviewQueryOptions,
  tradeLinkLookingForQueryOptions,
} from "@/features/looking-for/api/looking-for-list";
import { TradeLookingForBoard } from "@/features/looking-for/components/trade-looking-for-board";
import { useTradeDraft } from "@/features/trade-offers/api/use-trade-draft";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { addOfferedCard } from "@/features/trade-offers/lib/trade-draft";
import { SPACING } from "@/lib/constants/theme";
import type { TradeLookingForSectionProps } from "@/lib/interfaces/looking-for";

export function TradeLookingForSection({ link }: TradeLookingForSectionProps) {
  const { t } = useTranslation();
  const { data: overview, isError } = useQuery(tradeLinkLookingForOverviewQueryOptions(link));
  const { data: cards = [] } = useQuery({
    ...tradeLinkLookingForQueryOptions(link),
    enabled: isError || overview?.usesFullList === false,
  });
  const draft = useTradeDraft();
  if (overview?.usesFullList) return <TradeLookingForBoard link={link} overview={overview} />;
  if (cards.length === 0) return null;

  const offeredQuantityOf = (card: LookingForCard) =>
    draft.offered
      .filter((entry) => lookingForCardKey(entry) === lookingForCardKey(card))
      .reduce((sum, entry) => sum + entry.quantity, 0);

  const addToOffer = (card: LookingForCard) => {
    addOfferedCard({ ...card, condition: DEFAULT_CARD_CONDITION, isFoil: false });
    AccessibilityInfo.announceForAccessibility(t("lookingFor.guest.addedToOffer", { name: card.name }));
  };

  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" tone="secondary">
        {t("lookingFor.guest.description")}
      </AppText>
      <ListGroup>
        {cards.map((card) => {
          const offeredQuantity = offeredQuantityOf(card);
          return (
            <TradeCardRow
              key={lookingForCardKey(card)}
              name={card.name}
              subtitle={
                offeredQuantity > 0
                  ? `${lookingForCardSubtitle(card)} · ${t("lookingFor.guest.inOffer", { count: offeredQuantity })}`
                  : lookingForCardSubtitle(card)
              }
              selected={offeredQuantity > 0}
              imageUrl={card.imageUrl}
              right={
                <Button
                  size="sm"
                  variant="secondary"
                  icon="plus"
                  label={t("lookingFor.guest.addToOffer")}
                  accessibilityLabel={t("lookingFor.guest.addToOfferNamed", { name: card.name })}
                  onPress={() => addToOffer(card)}
                />
              }
            />
          );
        })}
      </ListGroup>
    </View>
  );
}
