import { RarityBadge } from "@/components/rarity-badge";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { usePriceSource } from "@/hooks/use-price-source";
import type { CardTileCaptionProps } from "@/lib/interfaces/cards";
import {
  NARROW_CAPTION_HIDDEN_CLASS,
  NARROW_CAPTION_ONLY_CLASS,
} from "@/lib/constants/card-grid";
import { cn } from "@/lib/utils";
import {
  DEFAULT_CARD_LANGUAGE,
  MISSING_PRICE_TEXT,
  priceChangeSinceScan,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function CardTileCaption({
  card,
  language,
  price,
  priceAtScan,
  foilPrice,
  nameAddon,
  metaAddon,
  isRarityDecorative = false,
  stacksPrices = false,
  className,
}: CardTileCaptionProps) {
  const { t } = useTranslation("cards");
  const { format } = usePriceSource();
  const setLabel = card.setName || card.set.toUpperCase();
  const shownLanguage = language || card.lang;
  const showsFoilPrice = foilPrice !== undefined;
  const priceText = (value: number | null) =>
    value != null ? format(value) : MISSING_PRICE_TEXT;
  const changeSinceScan = priceChangeSinceScan(priceAtScan, price);
  const changeSinceScanText =
    changeSinceScan && priceAtScan != null
      ? t("priceTable.priceChangeSinceScan", {
          change: changeSinceScan.percentLabel,
          price: format(priceAtScan),
        })
      : null;
  const regularPrice = price !== undefined && (
    <span className={cn("shrink-0 font-medium", !stacksPrices && "ml-auto pl-1")}>
      {changeSinceScan && (
        <span
          title={changeSinceScanText ?? undefined}
          className={cn(
            "mr-1 font-semibold",
            changeSinceScan.direction === "up"
              ? "text-success-foreground"
              : "text-destructive-strong dark:text-destructive",
          )}
        >
          <span className="sr-only">{changeSinceScanText}</span>
          <span aria-hidden="true">{changeSinceScan.percentLabel}</span>
        </span>
      )}
      {showsFoilPrice ? (
        <>
          <span className="sr-only">
            {t("priceTable.nonFoilPrice", { price: priceText(price) })}
          </span>
          <span aria-hidden="true">{priceText(price)}</span>
        </>
      ) : (
        priceText(price)
      )}
    </span>
  );
  return (
    <span
      className={cn(
        "@container flex min-w-0 flex-col gap-0.5 px-1 pt-1.5 pb-0.5 leading-tight",
        className,
      )}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate text-xs font-semibold" title={card.name}>
          {card.name}
        </span>
        {nameAddon}
      </span>
      <span className="truncate text-2xs text-foreground/70" title={setLabel}>
        {setLabel}
      </span>
      <span className="flex min-w-0 items-center gap-1.5 text-xs tabular-nums">
        <RarityBadge rarity={card.rarity} decorative={isRarityDecorative} />
        <span
          className="max-w-1/2 shrink-0 truncate font-semibold"
          title={setLabel}
        >
          {card.set.toUpperCase()}
        </span>
        {card.collectorNumber && (
          <span
            className="min-w-0 truncate text-foreground/70"
            title={`#${card.collectorNumber}`}
          >
            #{card.collectorNumber}
          </span>
        )}
        {shownLanguage && shownLanguage !== DEFAULT_CARD_LANGUAGE && (
          <span className="shrink-0 font-semibold text-foreground/70">
            {shownLanguage.toUpperCase()}
          </span>
        )}
        {metaAddon}
        {!stacksPrices && regularPrice && (
          <span className={cn("contents", NARROW_CAPTION_HIDDEN_CLASS)}>
            {regularPrice}
          </span>
        )}
      </span>
      {regularPrice && (
        <span
          className={cn(
            "min-w-0 text-xs tabular-nums",
            stacksPrices ? "flex" : NARROW_CAPTION_ONLY_CLASS,
          )}
        >
          {regularPrice}
        </span>
      )}
      {showsFoilPrice && (
        <span className={cn("flex min-w-0", !stacksPrices && "justify-end")}>
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums">
            <span className="sr-only">
              {t("priceTable.foilPrice", { price: priceText(foilPrice) })}
            </span>
            <span aria-hidden="true" className="inline-flex">
              <FoilFinishBadge className="shadow-none" />
            </span>
            <span aria-hidden="true">{priceText(foilPrice)}</span>
          </span>
        </span>
      )}
    </span>
  );
}
