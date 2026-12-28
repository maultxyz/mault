import { CardImage } from "@/components/card-image";
import { usePublicCardPrice } from "@/features/public-cards/api/use-public-card-price";
import { usePublicCardCopyLine } from "@/features/public-cards/lib/use-public-card-copy-line";
import type { PublicCardCopyRowProps } from "@/lib/interfaces/public-cards";
import { MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PublicCardCopyRow({ entry, showsPrices, onOpen }: PublicCardCopyRowProps) {
  const { t } = useTranslation("cards");
  const { formattedPrice } = usePublicCardPrice(entry);
  const copyLine = usePublicCardCopyLine();
  const { card } = entry;
  const setLine = `${card.setName} #${card.collectorNumber}`;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(entry.scanId)}
        aria-label={t("publicBrowse.copyDetails", {
          name: card.name,
          details: [setLine, copyLine(entry), showsPrices ? formattedPrice : null]
            .filter(Boolean)
            .join(", "),
        })}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left outline-none transition-colors hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
      >
        <span className="aspect-[2.5/3.5] w-9 shrink-0 overflow-hidden rounded-sm">
          <CardImage src={card.image?.small} alt="" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-control font-medium">{setLine}</span>
          <span className="truncate text-xs text-foreground/70">{copyLine(entry)}</span>
        </span>
        {showsPrices && (
          <span className="shrink-0 text-control font-semibold tabular-nums">
            {formattedPrice ?? MISSING_PRICE_TEXT}
          </span>
        )}
      </button>
    </li>
  );
}
