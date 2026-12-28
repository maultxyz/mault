import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShopCatalogActions } from "@/features/business/components/shop-catalog-actions";
import { ShopCatalogBadges } from "@/features/business/components/shop-catalog-badges";
import { shopCatalogSourceSummary } from "@/features/business/lib/shop-catalogs";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { RESERVATIONS_PATH, shopCatalogEditPath } from "@/lib/constants/business";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import { SHOP_CATALOG_LINK_CLASS } from "@/lib/constants/shop-catalogs";
import { TRADES_PATH } from "@/lib/constants/trade-offers";
import type { ShopCatalogListProps, ShopCatalogRowProps } from "@/lib/interfaces/shop-catalogs";
import { cn } from "@/lib/utils";
import type { ShopCatalog } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function CustomerAbilities({ catalog }: ShopCatalogRowProps) {
  const { t } = useTranslation("business");
  const acceptsTradeOffers = !!catalog.acceptsTradeOffers && !catalog.isKiosk;
  if (!catalog.allowsReservations && !acceptsTradeOffers) {
    return <span className="text-foreground/70">{t("shopCatalogs.can.browse")}</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1 md:flex-nowrap">
      {catalog.allowsReservations && (
        <Link to={RESERVATIONS_PATH} className={cn("text-primary", SHOP_CATALOG_LINK_CLASS)}>
          {t("shopCatalogs.can.reserve")}
        </Link>
      )}
      {acceptsTradeOffers && (
        <Link to={TRADES_PATH} className={cn("text-primary", SHOP_CATALOG_LINK_CLASS)}>
          {t("shopCatalogs.can.trade")}
        </Link>
      )}
    </span>
  );
}

function CatalogContents({ catalog }: ShopCatalogRowProps) {
  const { t } = useTranslation("business");
  const parts = [
    ...(catalog.showsPrices ? [t("shopCatalogs.shows.prices")] : []),
    ...(catalog.showsScans ? [t("shopCatalogs.shows.scans")] : []),
  ];
  return <>{parts.length > 0 ? parts.join(" · ") : t("shopCatalogs.shows.cardsOnly")}</>;
}

export function ShopCatalogList({ catalogs, isLocked, onShowLink }: ShopCatalogListProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const nameAndSources = (catalog: ShopCatalog) => (
    <span className="flex min-w-0 flex-col">
      {isLocked ? (
        <span className="truncate text-sm font-medium">{catalog.name}</span>
      ) : (
        <Link
          to={shopCatalogEditPath(catalog.guid)}
          className={cn("max-w-full self-start truncate text-sm font-medium", SHOP_CATALOG_LINK_CLASS)}
        >
          {catalog.name}
        </Link>
      )}
      <span className="truncate text-xs text-foreground/70">
        {shopCatalogSourceSummary(catalog) || t("shopCatalogs.noLiveSources")}
      </span>
    </span>
  );

  if (isMobile) {
    return (
      <ul aria-label={t("shopCatalogs.listLabel")} className={MOBILE_LIST_CLASS}>
        {catalogs.map((catalog) => (
          <li key={catalog.guid} className="flex flex-col gap-2 py-3">
            {nameAndSources(catalog)}
            <span className="flex flex-wrap gap-1">
              <ShopCatalogBadges catalog={catalog} />
            </span>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt className="text-foreground/70">{t("shopCatalogs.columns.shows")}</dt>
              <dd className="text-right">
                <CatalogContents catalog={catalog} />
              </dd>
              <dt className="text-foreground/70">{t("shopCatalogs.columns.customersCan")}</dt>
              <dd className="flex justify-end">
                <CustomerAbilities catalog={catalog} />
              </dd>
            </dl>
            <ShopCatalogActions catalog={catalog} isLocked={isLocked} onShowLink={onShowLink} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Table aria-label={t("shopCatalogs.listLabel")}>
      <TableHeader>
        <TableRow>
          <TableHead>{t("shopCatalogs.columns.catalog")}</TableHead>
          <TableHead>{t("shopCatalogs.columns.visibility")}</TableHead>
          <TableHead>{t("shopCatalogs.columns.shows")}</TableHead>
          <TableHead>{t("shopCatalogs.columns.customersCan")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("shopCatalogs.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {catalogs.map((catalog) => (
          <TableRow key={catalog.guid}>
            <TableCell className="w-full max-w-0">{nameAndSources(catalog)}</TableCell>
            <TableCell>
              <span className="flex gap-1">
                <ShopCatalogBadges catalog={catalog} />
              </span>
            </TableCell>
            <TableCell>
              <CatalogContents catalog={catalog} />
            </TableCell>
            <TableCell>
              <CustomerAbilities catalog={catalog} />
            </TableCell>
            <TableCell>
              <ShopCatalogActions catalog={catalog} isLocked={isLocked} onShowLink={onShowLink} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
