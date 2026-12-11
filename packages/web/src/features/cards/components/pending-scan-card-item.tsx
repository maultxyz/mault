import { CardImage } from "@/components/card-image";
import { Badge } from "@/components/ui/badge";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { usePriceSource } from "@/hooks/use-price-source";
import type { PendingScanCardItemProps } from "@/lib/interfaces/cards";
import { savedCardFinish } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PendingScanCardItem({
  card,
  finish,
  condition,
}: PendingScanCardItemProps) {
  const { t } = useTranslation("cards");
  const { priceOf } = usePriceSource();
  return (
    <div
      aria-busy="true"
      className="relative rounded-card bg-card p-1.5 animate-in fade-in-0 zoom-in-90 duration-300 motion-reduce:animate-none"
    >
      <span className="sr-only">
        {t("cardGrid.pendingScanSavingName", { name: card.name })}
      </span>
      <div className="aspect-[2.5/3.5] rounded-lg overflow-hidden animate-pulse motion-reduce:animate-none motion-reduce:opacity-60">
        <CardImage
          src={card.image?.normal || card.image?.small}
          placeholderSrc={card.image?.small}
          alt=""
        />
      </div>
      <Badge
        variant="secondary"
        aria-hidden="true"
        className="absolute top-2 left-2 z-20 shadow-md"
      >
        {t("cardGrid.pendingScanSaving")}
      </Badge>
      <CardTileCaption card={card} price={priceOf(card, finish ?? savedCardFinish(card), condition)} />
    </div>
  );
}
