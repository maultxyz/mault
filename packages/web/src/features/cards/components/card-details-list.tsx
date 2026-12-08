import { formatManaCost } from "@/features/cards/lib/format-mana-cost";
import type { CardDetailsListProps } from "@/lib/interfaces/cards";
import { IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useRarityGameKey } from "@/hooks/use-rarity-game-key";
import { raritySwatch } from "@/lib/card-swatches";

export function CardDetailsList({ card, showsName = true }: CardDetailsListProps) {
  const { t } = useTranslation("cards");
  const rarityGameKey = useRarityGameKey();

  return (
    <>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-sm">
        {showsName && (
          <>
            <dt className="text-foreground/70">{t("cardDetailPanel.name")}</dt>
            <dd>{card.name}</dd>
          </>
        )}
        <dt className="text-foreground/70">{t("cardDetailPanel.set")}</dt>
        <dd>
          {`${card.setName} (${card.set.toUpperCase()}) #${card.collectorNumber}`}
        </dd>
        {card.rarity && (
          <>
            <dt className="text-foreground/70">
              {t("cardDetailPanel.rarity")}
            </dt>
            <dd className="flex items-center gap-2 capitalize">
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: raritySwatch(card.rarity, rarityGameKey).bg }}
              />
              {card.rarity}
            </dd>
          </>
        )}
        {card.manaCost && (
          <>
            <dt className="text-foreground/70">
              {t("cardDetailPanel.manaCost")}
            </dt>
            <dd>{formatManaCost(card.manaCost)}</dd>
          </>
        )}
        {card.power != null && card.toughness != null && (
          <>
            <dt className="text-foreground/70">
              {t("cardDetailPanel.powerToughness")}
            </dt>
            <dd>
              {card.power}/{card.toughness}
            </dd>
          </>
        )}
        {card.artist && (
          <>
            <dt className="text-foreground/70">
              {t("cardDetailPanel.artist")}
            </dt>
            <dd>{card.artist}</dd>
          </>
        )}
        {card.isFallbackData && (
          <>
            <dt className="text-foreground/70">
              {t("cardDetailPanel.dataSource")}
            </dt>
            <dd>{t("cardDetailPanel.fallbackData")}</dd>
          </>
        )}
      </dl>
      {card.sourceUrl && (
        <a
          href={card.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline w-fit"
        >
          {t("cardPicker.viewSource")}
          <IconExternalLink className="size-3.5" />
        </a>
      )}
    </>
  );
}
