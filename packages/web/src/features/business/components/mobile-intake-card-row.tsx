import { CardThumbnail } from "@/components/card-thumbnail";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { IntakeOfferInlineForm } from "@/features/business/components/intake-offer-inline-form";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { usePriceSource } from "@/hooks/use-price-source";
import type { MobileIntakeCardRowProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { IconPencil } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileIntakeCardRow({
  card,
  amountMode,
  showsMarket,
  buylistOffer,
  isEditing,
  isSelecting,
  isChecked,
  onOpen,
  onToggleChecked,
  onStartEdit,
  onCancelEdit,
  onSaveOffer,
}: MobileIntakeCardRowProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const amount = amountMode === "showCost" ? card.acquisitionCost : card.offer;
  const amountText = amount != null ? format(amount) : MISSING_PRICE_TEXT;
  const marketText = card.marketPrice != null ? format(card.marketPrice) : MISSING_PRICE_TEXT;
  const isBelowMinimum = card.belowMinimum && amountMode !== "showCost";
  const printing = [
    `${card.card.set.toUpperCase()} ${card.card.collectorNumber}`.trim(),
    card.condition,
  ].join(" · ");
  const details = (
    <>
      <CardThumbnail image={card.card.image} className="w-10" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            "flex min-w-0 items-center gap-1.5 text-sm font-medium",
            isBelowMinimum && "text-foreground/70",
          )}
        >
          <span className="truncate">{card.card.name}</span>
          {card.isFoil && <FoilFinishBadge className="shrink-0" />}
        </span>
        <span className="truncate text-xs text-foreground/70">{printing}</span>
        {(showsMarket || isBelowMinimum) && (
          <span className="truncate text-xs tabular-nums text-foreground/70">
            {[
              showsMarket ? `${t("table.market")} ${marketText}` : null,
              isBelowMinimum ? t("intake.belowMinimum.rowTitle") : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </span>
    </>
  );

  return (
    <li className="flex flex-col gap-2 py-2">
      <div className="flex items-center gap-2">
        {isSelecting ? (
          <div
            role="presentation"
            className="flex min-w-0 flex-1 items-center gap-3"
            onClick={onToggleChecked}
          >
            <Checkbox
              checked={isChecked}
              aria-label={t("intake.remove.selectRow", { name: card.card.name })}
              onCheckedChange={onToggleChecked}
              onClick={(event) => event.stopPropagation()}
            />
            {details}
          </div>
        ) : (
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left"
            onClick={onOpen}
          >
            {details}
          </button>
        )}
        {amountMode === "editOffer" && !isSelecting ? (
          <Button
            variant="ghost"
            className="-mr-2 shrink-0 font-medium tabular-nums"
            aria-expanded={isEditing}
            aria-label={[
              amountText,
              t("offerEditor.edit", { name: card.card.name }),
              ...(card.hasManualOffer ? [t("offerEditor.manual")] : []),
            ].join(", ")}
            onClick={isEditing ? onCancelEdit : onStartEdit}
          >
            {amountText}
            <IconPencil className={card.hasManualOffer ? "text-primary" : "opacity-40"} />
          </Button>
        ) : (
          amountMode !== "none" && (
            <p className="shrink-0 text-sm font-medium tabular-nums">
              <span className="sr-only">
                {`${t(amountMode === "showCost" ? "table.cost" : "table.offer")}: `}
              </span>
              {amountText}
            </p>
          )
        )}
      </div>
      {isEditing && !isSelecting && (
        <IntakeOfferInlineForm
          card={card}
          buylistOffer={buylistOffer}
          onCancel={onCancelEdit}
          onSave={onSaveOffer}
        />
      )}
    </li>
  );
}
