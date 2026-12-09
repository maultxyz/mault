import { CardImage } from "@/components/card-image";
import { CardDetailPrinting } from "@/features/cards/components/card-detail-printing";
import { CardDetailStatusLine } from "@/features/cards/components/card-detail-status-line";
import { usePriceSource } from "@/hooks/use-price-source";
import { CARD_DETAIL_MOBILE_THUMB_CLASS } from "@/lib/constants/cards";
import type { CardDetailMobileHeaderProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function CardDetailMobileHeader({
  card,
  name,
  typeLine,
  price,
  showsPrice,
  location,
  statuses,
  showsThumbnail,
  onOpenImage,
  trailing,
}: CardDetailMobileHeaderProps) {
  const { t } = useTranslation("cards");
  const { format } = usePriceSource();
  const image = card?.image;
  const art = (
    <CardImage
      src={image?.normal || image?.small}
      placeholderSrc={image?.small}
      alt={onOpenImage ? "" : name}
      loading="eager"
    />
  );
  return (
    <div className="flex items-start gap-4">
      {showsThumbnail &&
        image &&
        (onOpenImage ? (
          <button
            type="button"
            onClick={onOpenImage}
            aria-label={`${name}, ${t("cardDetailPanel.openImage")}`}
            className={cn(
              "relative aspect-[2.5/3.5] overflow-hidden rounded-lg border",
              CARD_DETAIL_MOBILE_THUMB_CLASS,
            )}
          >
            {art}
          </button>
        ) : (
          <div
            className={cn(
              "relative aspect-[2.5/3.5] overflow-hidden rounded-lg border",
              CARD_DETAIL_MOBILE_THUMB_CLASS,
            )}
          >
            {art}
          </div>
        ))}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start gap-2">
          <h2 className="min-w-0 flex-1 font-heading text-base font-semibold">
            {name}
          </h2>
          {trailing}
        </div>
        {showsPrice && (
          <p className="text-base font-semibold tabular-nums">
            {price != null ? (
              format(price)
            ) : (
              <>
                <span aria-hidden="true">{MISSING_PRICE_TEXT}</span>
                <span className="sr-only">{t("cardDetailPanel.noPrice")}</span>
              </>
            )}
          </p>
        )}
        {card && <CardDetailPrinting card={card} />}
        {typeLine && (
          <p className="text-sm text-foreground/70">{typeLine}</p>
        )}
        <CardDetailStatusLine statuses={statuses} />
        {location && (
          <p className="flex min-w-0 items-center gap-1 text-sm text-foreground/70 [&_svg]:size-3.5 [&_svg]:shrink-0">
            {location.icon}
            <span className="truncate">{location.label}</span>
          </p>
        )}
      </div>
    </div>
  );
}
