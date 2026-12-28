import { Button } from "@/components/ui/button";
import { DetailSection } from "@/features/cards/components/detail-section";
import { publicCardsPageQueryOptions } from "@/features/public-cards/api/public-cards";
import { PublicCardCopyRow } from "@/features/public-cards/components/public-card-copy-row";
import {
  PUBLIC_CARD_COPIES_REQUEST_SIZE,
  PUBLIC_CARD_COPIES_SHOWN,
} from "@/lib/constants/public-cards";
import type { PublicCardCopiesProps } from "@/lib/interfaces/public-cards";
import {
  DEFAULT_PUBLIC_CARD_SORT,
  EMPTY_PUBLIC_CARD_FILTERS,
  PUBLIC_CARDS_SEARCH_MAX_LENGTH,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function PublicCardCopies({
  source,
  entry,
  showsPrices,
  onOpenCard,
  onShowAll,
}: PublicCardCopiesProps) {
  const { t } = useTranslation("cards");
  const { data } = useQuery({
    ...publicCardsPageQueryOptions(source, {
      page: 1,
      pageSize: PUBLIC_CARD_COPIES_REQUEST_SIZE,
      sort: showsPrices ? "price-asc" : DEFAULT_PUBLIC_CARD_SORT,
      search: entry.card.name.slice(0, PUBLIC_CARDS_SEARCH_MAX_LENGTH),
      gameKey: entry.gameKey ?? null,
      filters: EMPTY_PUBLIC_CARD_FILTERS,
    }),
    placeholderData: undefined,
  });
  const sameName = (data?.cards ?? []).filter((copy) => copy.card.name === entry.card.name);
  const others = sameName.filter((copy) => copy.scanId !== entry.scanId);
  if (others.length === 0) return null;

  return (
    <DetailSection title={t("publicBrowse.copiesHeading")}>
      <ul className="-mx-1.5 flex flex-col">
        {others.slice(0, PUBLIC_CARD_COPIES_SHOWN).map((copy) => (
          <PublicCardCopyRow
            key={copy.scanId}
            entry={copy}
            showsPrices={showsPrices}
            onOpen={onOpenCard}
          />
        ))}
      </ul>
      {others.length > PUBLIC_CARD_COPIES_SHOWN && (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => onShowAll(entry.card.name)}
        >
          {t("publicBrowse.showAllCopies", { count: data?.total ?? sameName.length })}
        </Button>
      )}
    </DetailSection>
  );
}
