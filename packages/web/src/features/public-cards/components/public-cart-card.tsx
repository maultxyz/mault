import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import type { PublicCartCardProps } from "@/lib/interfaces/public-cards";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicCartCard({ entry, priceLabel, status, onRemove }: PublicCartCardProps) {
  const { t } = useTranslation("cards");
  const { t: tCommon } = useTranslation("common");
  const { card } = entry;
  const details = [
    { label: t("reservations.cartCardSet"), value: `${card.setName} (${card.set.toUpperCase()}) #${card.collectorNumber}` },
    { label: t("reservations.cartCardRarity"), value: card.rarity, isCapitalized: true },
    { label: t("condition.label"), value: entry.condition ? t(`condition.names.${entry.condition}`) : null },
    {
      label: t("reservations.cartCardFinish"),
      value: [entry.isFoil ? (entry.foilType ?? t("foil")) : t("reservations.cartCardNonFoil"), entry.stamp]
        .filter(Boolean)
        .join(" · "),
    },
    { label: t("language"), value: entry.language ? entry.language.toUpperCase() : null },
  ].filter((detail) => detail.value);

  return (
    <li className="flex gap-3 rounded-lg bg-foreground/6 p-2.5">
      <div className="aspect-[2.5/3.5] w-24 shrink-0 overflow-hidden rounded-md md:w-28">
        <CardImage
          src={card.image?.normal || card.image?.small || ""}
          placeholderSrc={card.image?.small}
          alt={card.name}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-control font-medium">{card.name}</span>
            {card.typeLine && <span className="text-xs text-foreground/70">{card.typeLine}</span>}
          </div>
          {priceLabel != null && (
            <span className="shrink-0 text-control font-medium tabular-nums">{priceLabel}</span>
          )}
        </div>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-xs">
          {details.map((detail) => (
            <div key={detail.label} className="contents">
              <dt className="text-foreground/70">{detail.label}</dt>
              <dd className={detail.isCapitalized ? "truncate capitalize" : "truncate"}>{detail.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex items-center gap-2">
          {status}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="ml-auto"
            aria-label={tCommon("a11y.removeItem", { name: card.name })}
            onClick={onRemove}
          >
            <IconTrash />
          </Button>
        </div>
      </div>
    </li>
  );
}
