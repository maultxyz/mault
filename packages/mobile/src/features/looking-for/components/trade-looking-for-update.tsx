import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { useTradeLookingForUpdate } from "@/features/looking-for/api/use-trade-looking-for-update";
import type { TradeLookingForUpdateProps } from "@/lib/interfaces/looking-for";

export function TradeLookingForUpdate({ offer }: TradeLookingForUpdateProps) {
  const { t } = useTranslation();
  const { matchedCards, canEdit, isSaving, removeMatchedCards } = useTradeLookingForUpdate(offer.offered);

  if (matchedCards.length === 0 || offer.status === "declined") return null;

  const isReceived = offer.status === "accepted";
  const cardNames = matchedCards.map((card) => card.name).join(", ");

  return (
    <Callout
      tone="info"
      title={t(isReceived ? "lookingFor.trade.receivedTitle" : "lookingFor.trade.offeredTitle", {
        count: matchedCards.length,
      })}
      description={isReceived && !canEdit ? `${cardNames}. ${t("lookingFor.managersOnly")}` : cardNames}
      action={
        isReceived && canEdit ? (
          <Button
            size="sm"
            variant="secondary"
            label={t("lookingFor.trade.remove")}
            loading={isSaving}
            disabled={isSaving}
            onPress={removeMatchedCards}
          />
        ) : undefined
      }
    />
  );
}
