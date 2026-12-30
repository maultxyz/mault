import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { CardPurchaseLinksProps } from "@/lib/interfaces/cards";
import {
  PRICE_SOURCES,
  priceSourceName,
} from "@magic-vault/shared";
import { IconExternalLink } from "@tabler/icons-react";

export function CardPurchaseLinks({ card }: CardPurchaseLinksProps) {
  const showsManapoolPrices = useFeatureFlag("manapoolPrices");
  const links = PRICE_SOURCES.flatMap((source) => {
    const url = showsManapoolPrices || source !== "manapool" ? card.purchaseLinks?.[source] : undefined;
    return url ? [{ source, url }] : [];
  });
  if (links.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {links.map(({ source, url }) => (
        <a
          key={source}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline w-fit"
        >
          {priceSourceName(source)}
          <IconExternalLink className="size-3.5" />
        </a>
      ))}
    </div>
  );
}
