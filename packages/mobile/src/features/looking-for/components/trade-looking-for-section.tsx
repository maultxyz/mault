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
import { SectionHeader } from "@/components/ui/section-header";
import { tradeLinkLookingForQueryOptions } from "@/features/looking-for/api/looking-for-list";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { addOfferedCard } from "@/features/trade-offers/lib/trade-draft";
import { SPACING } from "@/lib/constants/theme";
import type { TradeLookingForSectionProps } from "@/lib/interfaces/looking-for";

export function TradeLookingForSection({ link }: TradeLookingForSectionProps) {
  const { t } = useTranslation();
  const { data: cards = [] } = useQuery(tradeLinkLookingForQueryOptions(link));
  if (cards.length === 0) return null;

  const addToOffer = (card: LookingForCard) => {
    addOfferedCard({ ...card, condition: DEFAULT_CARD_CONDITION, isFoil: false });
    AccessibilityInfo.announceForAccessibility(t("lookingFor.guest.addedToOffer", { name: card.name }));
  };

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("lookingFor.guest.title")} />
      <AppText size="xs" tone="secondary">
        {t("lookingFor.guest.description")}
      </AppText>
      <ListGroup>
        {cards.map((card) => (
          <TradeCardRow
            key={lookingForCardKey(card)}
            name={card.name}
            subtitle={lookingForCardSubtitle(card)}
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
        ))}
      </ListGroup>
    </View>
  );
}
