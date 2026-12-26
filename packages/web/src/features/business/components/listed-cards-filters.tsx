import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useReleasedMarketplaces } from "@/features/business/api/use-marketplace-listings-enabled";
import { LISTED_CARDS_FILTER_ALL } from "@/lib/constants/listings";
import type { ListedCardsFilterControlsProps } from "@/lib/interfaces/listings";
import { LISTED_CARD_SORTS, type ListedCardSort } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function ListedCardsFilterControls({ filters, onChange }: ListedCardsFilterControlsProps) {
  const { t } = useTranslation("business");
  const { orgId } = useBusinessAccess();
  const marketplaces = useReleasedMarketplaces();
  const { data: overview } = useQuery(businessOverviewQueryOptions(orgId));
  const collections = (overview?.listingReadiness?.collections ?? []).filter(
    ({ guid, listedCardCount }) => listedCardCount > 0 || guid === filters.collectionGuid,
  );
  const marketplaceName = marketplaces.find(({ key }) => key === filters.marketplace)?.name;
  const collectionName = collections.find(({ guid }) => guid === filters.collectionGuid)?.name;
  return (
    <div className="flex flex-wrap items-center gap-1.5 max-md:grid max-md:grid-cols-2">
      <Select
        value={filters.marketplace ?? LISTED_CARDS_FILTER_ALL}
        onValueChange={(value) =>
          onChange({ marketplace: marketplaces.find(({ key }) => key === value)?.key ?? null })
        }
      >
        <SelectTrigger className="w-44 max-md:w-full" aria-label={t("listedCards.filters.marketplace")}>
          <SelectValue>{marketplaceName ?? t("listedCards.filters.allMarketplaces")}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={LISTED_CARDS_FILTER_ALL}>{t("listedCards.filters.allMarketplaces")}</SelectItem>
          {marketplaces.map((marketplace) => (
            <SelectItem key={marketplace.key} value={marketplace.key}>
              {marketplace.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={filters.collectionGuid ?? LISTED_CARDS_FILTER_ALL}
        onValueChange={(value) =>
          onChange({ collectionGuid: value === LISTED_CARDS_FILTER_ALL ? null : (value as string) })
        }
      >
        <SelectTrigger className="w-44 max-md:w-full" aria-label={t("listedCards.filters.collection")}>
          <SelectValue>{collectionName ?? t("listedCards.filters.allCollections")}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={LISTED_CARDS_FILTER_ALL}>{t("listedCards.filters.allCollections")}</SelectItem>
          {collections.map((collection) => (
            <SelectItem key={collection.guid} value={collection.guid}>
              {collection.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={filters.sort} onValueChange={(value) => onChange({ sort: value as ListedCardSort })}>
        <SelectTrigger className="w-44 max-md:col-span-2 max-md:w-full" aria-label={t("listedCards.sort.label")}>
          <SelectValue>{t(`listedCards.sort.${filters.sort}`)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {LISTED_CARD_SORTS.map((sort) => (
            <SelectItem key={sort} value={sort}>
              {t(`listedCards.sort.${sort}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
