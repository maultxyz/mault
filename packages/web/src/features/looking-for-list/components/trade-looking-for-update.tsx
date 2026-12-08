import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { useTradeLookingForUpdate } from "@/features/looking-for-list/api/use-trade-looking-for-update";
import type { TradeLookingForUpdateProps } from "@/lib/interfaces/looking-for-list";
import { IconListSearch, IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function TradeLookingForUpdate({ offer }: TradeLookingForUpdateProps) {
  const { t, i18n } = useTranslation("common");
  const { matchedCards, canEdit, isSaving, removeMatchedCards } = useTradeLookingForUpdate(
    offer.offered,
  );

  if (matchedCards.length === 0 || offer.status === "declined") return null;

  const isReceived = offer.status === "accepted";
  const cardNames = new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(
    matchedCards.map((card) => card.name),
  );

  return (
    <Callout
      variant="info"
      icon={IconListSearch}
      title={t(
        isReceived ? "tradeOffers.lookingFor.receivedTitle" : "tradeOffers.lookingFor.offeredTitle",
        { count: matchedCards.length },
      )}
      action={
        isReceived && canEdit ? (
          <Button type="button" variant="outline" disabled={isSaving} onClick={removeMatchedCards}>
            {isSaving && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
            {t("tradeOffers.lookingFor.remove")}
          </Button>
        ) : undefined
      }
    >
      {cardNames}
      {isReceived && !canEdit && ` ${t("tradeOffers.lookingFor.managersOnly")}`}
    </Callout>
  );
}
