import { Button } from "@/components/ui/button";
import type { LookingForOfferToggleProps } from "@/lib/interfaces/looking-for-list";
import { toast } from "@/lib/toast";
import { useTradeOfferContext } from "@/lib/trade-offer-context";
import { lookingForCardKey } from "@magic-vault/shared";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function LookingForOfferToggle({ card }: LookingForOfferToggleProps) {
  const { t } = useTranslation("cards");
  const tradeOffer = useTradeOfferContext();
  if (!tradeOffer) return null;

  const isOffered = tradeOffer.offered.some(
    (draft) => lookingForCardKey(draft.option) === lookingForCardKey(card),
  );
  const toggle = () => {
    if (isOffered) {
      tradeOffer.removeOffered(card);
      return;
    }
    if (!tradeOffer.addOffered(card)) return;
    toast.success(t("lookingFor.addedToOffer", { name: card.name }), {
      action: { label: t("lookingFor.openOffer"), onClick: tradeOffer.openComposer },
    });
  };

  const visibleLabel = t(isOffered ? "lookingFor.inOffer" : "lookingFor.offerThis");

  return (
    <Button
      type="button"
      variant={isOffered ? "selected" : "outline"}
      aria-pressed={isOffered}
      aria-label={`${visibleLabel}: ${card.name}`}
      onClick={toggle}
    >
      {isOffered ? <IconCheck /> : <IconPlus />}
      {visibleLabel}
    </Button>
  );
}
