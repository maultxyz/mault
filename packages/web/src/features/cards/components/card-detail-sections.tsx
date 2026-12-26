import { CardDetailsList } from "@/features/cards/components/card-details-list";
import { CardPriceDetails } from "@/features/cards/components/card-price-details";
import { CardPriceHistory } from "@/features/cards/components/card-price-history";
import { CardPurchaseLinks } from "@/features/cards/components/card-purchase-links";
import { DetailSection } from "@/features/cards/components/detail-section";
import { useDataSectionOn } from "@/features/data-sections/api/use-data-section-on";
import type {
  CardPricesSectionProps,
  CardRulesSectionProps,
} from "@/lib/interfaces/cards";
import { DEFAULT_CARD_LANGUAGE } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function CardRulesSection({ card, showsName }: CardRulesSectionProps) {
  const { t } = useTranslation("cards");
  return (
    <DetailSection title={t("cardDetailPanel.details")}>
      <div className="flex flex-col gap-4 md:gap-2">
        <CardDetailsList card={card} showsName={showsName} />
        {card.text && (
          <p className="rounded-lg bg-foreground/6 p-3 text-sm whitespace-pre-line leading-relaxed">
            {card.text}
          </p>
        )}
      </div>
    </DetailSection>
  );
}

export function CardPricesSection({
  card,
  gameKey,
  lang,
  isFoil,
  foilType,
  stamp,
  condition,
  leading,
  afterPriceDetails,
  children,
}: CardPricesSectionProps) {
  const { t } = useTranslation("cards");
  const showsPriceHistory = useDataSectionOn("priceHistory");
  return (
    <DetailSection title={t("cardDetailPanel.prices")}>
      <div className="flex flex-col gap-4 md:gap-2">
        {leading}
        <CardPriceDetails
          card={card}
          isFoil={isFoil}
          foilType={foilType}
          stamp={stamp}
          condition={condition}
        />
        {afterPriceDetails}
        {gameKey && showsPriceHistory && (
          <CardPriceHistory
            card={card}
            gameKey={card.gameKey ?? gameKey}
            lang={card.lang ?? lang ?? DEFAULT_CARD_LANGUAGE}
            isFoil={isFoil ?? false}
            foilType={foilType}
            stamp={stamp}
          />
        )}
        <CardPurchaseLinks card={card} />
        {children}
      </div>
    </DetailSection>
  );
}
