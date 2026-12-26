import { CardThumbnail } from "@/components/card-thumbnail";
import { MissingPrice } from "@/components/missing-price";
import { MobileListRow } from "@/components/mobile-list-row";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDay } from "@/features/business/lib/format";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { ListedCardsListProps } from "@/lib/interfaces/listings";
import { formatPriceInCurrency, marketplaceByKey, type ListedCard } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

const thumbnailImageOf = (card: ListedCard) => ({
  small: card.imageUrl ?? card.largeImageUrl ?? "",
  normal: card.largeImageUrl ?? card.imageUrl ?? "",
});

const printingOf = (card: ListedCard) =>
  [card.setName, card.collectorNumber && `#${card.collectorNumber}`].filter(Boolean).join(" ");

const marketplaceNameOf = (key: string) => marketplaceByKey(key)?.name ?? key;

export function ListedCardsTable({ data, onOpen }: ListedCardsListProps) {
  const { t } = useTranslation("business");
  const money = (price: number | null) =>
    price === null ? <MissingPrice /> : formatPriceInCurrency(price, data.currency);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("table.card")}</TableHead>
          <TableHead>{t("table.condition")}</TableHead>
          <TableHead>{t("table.collection")}</TableHead>
          <TableHead>{t("table.location")}</TableHead>
          <TableHead>{t("listedCards.columns.listedOn")}</TableHead>
          <TableHead className="text-right">{t("listedCards.columns.sentPrice")}</TableHead>
          <TableHead className="text-right">{t("listedCards.columns.sellPrice")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.cards.map((card) => (
          <TableRow
            key={card.scanId}
            className="group relative hover:bg-foreground/6 focus-within:bg-foreground/6"
          >
            <TableCell className="max-w-80">
              <button
                type="button"
                onClick={() => onOpen(card)}
                className="flex w-full min-w-0 items-center gap-2.5 rounded-sm text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="relative z-10">
                  <CardThumbnail image={thumbnailImageOf(card)} previewName={card.name} />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium group-hover:underline">{card.name}</span>
                  <span className="flex min-w-0 items-center gap-1 text-xs text-foreground/70">
                    <span className="truncate">{printingOf(card)}</span>
                    {card.isFoil && <FoilFinishBadge foilType={card.foilType} />}
                  </span>
                </span>
              </button>
            </TableCell>
            <TableCell>
              {card.condition && (
                <Badge variant="outline">{t(`pricingRules.conditions.${card.condition}`)}</Badge>
              )}
            </TableCell>
            <TableCell className="max-w-44 truncate">{card.collectionName}</TableCell>
            <TableCell className="max-w-36 truncate text-foreground/70">
              {card.locationName ?? <span aria-hidden="true">-</span>}
            </TableCell>
            <TableCell>
              <ul className="flex flex-col gap-0.5">
                {card.listings.map((listing) => (
                  <li key={listing.marketplace} className="flex items-baseline gap-1.5">
                    <span>{marketplaceNameOf(listing.marketplace)}</span>
                    <span className="text-xs text-foreground/70">{formatDay(listing.listedAt)}</span>
                  </li>
                ))}
              </ul>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              <ul className="flex flex-col gap-0.5">
                {card.listings.map((listing) => (
                  <li key={listing.marketplace}>
                    {card.listings.length > 1 && (
                      <span className="sr-only">{marketplaceNameOf(listing.marketplace)} </span>
                    )}
                    {money(listing.sentPrice)}
                  </li>
                ))}
              </ul>
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">{money(card.sellPrice)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function ListedCardsMobileList({ data, onOpen }: ListedCardsListProps) {
  const { t } = useTranslation("business");
  return (
    <ul className={MOBILE_LIST_CLASS}>
      {data.cards.map((card) => (
        <li key={card.scanId}>
          <MobileListRow
            leading={<CardThumbnail image={thumbnailImageOf(card)} className="w-11" />}
            label={card.name}
            description={[
              printingOf(card),
              card.condition && t(`pricingRules.conditions.${card.condition}`),
              card.isFoil && (card.foilType ?? t("table.foil")),
            ]
              .filter(Boolean)
              .join(" · ")}
            details={
              <span className="block text-xs font-normal text-foreground/70">
                <span className="block truncate">
                  {[card.collectionName, card.locationName].filter(Boolean).join(" · ")}
                </span>
                {card.listings
                  .map((listing) =>
                    [
                      marketplaceNameOf(listing.marketplace),
                      listing.sentPrice !== null && formatPriceInCurrency(listing.sentPrice, data.currency),
                    ]
                      .filter(Boolean)
                      .join(" "),
                  )
                  .join(" · ")}
              </span>
            }
            value={
              card.sellPrice === null ? <MissingPrice /> : formatPriceInCurrency(card.sellPrice, data.currency)
            }
            onClick={() => onOpen(card)}
          />
        </li>
      ))}
    </ul>
  );
}
