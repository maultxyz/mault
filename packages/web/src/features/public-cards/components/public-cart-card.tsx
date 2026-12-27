import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import { usePublicCardCopyLine } from "@/features/public-cards/lib/use-public-card-copy-line";
import type { PublicCartCardProps } from "@/lib/interfaces/public-cards";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicCartCard({ entry, priceLabel, status, onRemove }: PublicCartCardProps) {
  const { t: tCommon } = useTranslation("common");
  const copyLine = usePublicCardCopyLine();
  const { card } = entry;

  return (
    <li className="flex items-center gap-2.5 py-2">
      <div className="aspect-[2.5/3.5] w-12 shrink-0 overflow-hidden rounded-md">
        <CardImage src={card.image?.small || card.image?.normal} alt="" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-control font-medium" title={card.name}>
          {card.name}
        </span>
        <span className="truncate text-xs text-foreground/70">
          {`${card.setName} #${card.collectorNumber}`}
        </span>
        <span className="truncate text-xs text-foreground/70">{copyLine(entry)}</span>
        {status}
      </div>
      <div className="flex shrink-0 items-center gap-2.5 max-md:flex-col max-md:items-end max-md:gap-0">
        {priceLabel != null && (
          <span className="text-control font-semibold tabular-nums">{priceLabel}</span>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={tCommon("a11y.removeItem", { name: card.name })}
          onClick={onRemove}
        >
          <IconTrash />
        </Button>
      </div>
    </li>
  );
}
