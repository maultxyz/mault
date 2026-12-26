import { DEFAULT_CARD_LANGUAGE } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { Surface } from "@/components/ui/surface";
import { CardDetailsList } from "@/features/cards/components/card-details-list";
import { CardPriceDetails } from "@/features/cards/components/card-price-details";
import { CardPriceHistory } from "@/features/cards/components/card-price-history";
import { CardPurchaseLinks } from "@/features/cards/components/card-purchase-links";
import { useDataSectionOn } from "@/hooks/use-data-section-on";
import { SPACING } from "@/lib/constants/theme";
import type { CardDetailInfoSectionsProps } from "@/lib/interfaces/cards";

export function CardDetailInfoSections({
  card,
  gameKey,
  lang,
  isFoil,
  foilType,
  stamp,
  condition,
  pricingSection,
  afterPriceDetails,
}: CardDetailInfoSectionsProps) {
  const { t } = useTranslation();
  const showsPriceHistory = useDataSectionOn("priceHistory");
  return (
    <>
      <CollapsibleSection title={t("cardDetail.details")} initiallyOpen>
        <Surface>
          <CardDetailsList card={card} />
        </Surface>
      </CollapsibleSection>
      {pricingSection}
      <CollapsibleSection title={t("cardDetail.prices")} initiallyOpen>
        <Surface style={{ gap: SPACING.md }}>
          <CardPriceDetails card={card} isFoil={isFoil} foilType={foilType} stamp={stamp} condition={condition} />
          {gameKey && showsPriceHistory ? (
            <CardPriceHistory
              card={card}
              gameKey={card.gameKey ?? gameKey}
              lang={card.lang ?? lang ?? DEFAULT_CARD_LANGUAGE}
              isFoil={isFoil}
              foilType={foilType}
              stamp={stamp}
            />
          ) : null}
          <CardPurchaseLinks card={card} />
        </Surface>
        {afterPriceDetails}
      </CollapsibleSection>
    </>
  );
}
