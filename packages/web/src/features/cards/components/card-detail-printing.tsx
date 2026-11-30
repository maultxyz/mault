import { RarityBadge } from "@/components/rarity-badge";
import type { CardDetailPrintingProps } from "@/lib/interfaces/cards";
import { rarityLabel } from "@magic-vault/shared";

export function CardDetailPrinting({ card }: CardDetailPrintingProps) {
  const setCode = card.set.toUpperCase();
  const setName = card.setName || setCode;
  const rarity = card.rarity ? rarityLabel(card.rarity) : "";
  return (
    <p className="flex min-w-0 items-center gap-1.5 text-sm">
      {rarity && (
        <>
          <RarityBadge rarity={card.rarity} decorative />
          <span className="shrink-0 font-medium">{rarity}</span>
          <span aria-hidden="true" className="text-foreground/70">
            ·
          </span>
        </>
      )}
      <span className="min-w-0 truncate" title={setName}>
        {setName}
      </span>
      {setName !== setCode && (
        <span className="shrink-0 font-semibold uppercase text-foreground/70">
          {setCode}
        </span>
      )}
      {card.collectorNumber && (
        <span className="shrink-0 tabular-nums text-foreground/70">
          #{card.collectorNumber}
        </span>
      )}
    </p>
  );
}
