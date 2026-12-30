import { ListPagination } from "@/components/list-pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMarkReadyToList } from "@/features/business/api/use-mark-ready-to-list";
import { ListingCount } from "@/features/business/components/listings-count";
import { MarkReadyToListButton } from "@/features/business/components/mark-ready-to-list-button";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { collectionViewPath } from "@/lib/constants/collections";
import {
  LISTINGS_COLLECTIONS_PAGE_SIZE,
  LISTINGS_COLLECTIONS_SECTION_ID,
  LISTINGS_SECTION_HEADING_CLASS,
} from "@/lib/constants/listings";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { CollectionListingRow, ListingsCollectionsProps } from "@/lib/interfaces/listings";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function ListingsCollections({ rows }: ListingsCollectionsProps) {
  const { t, i18n } = useTranslation("business");
  const isMobile = useIsMobile();
  const pagination = useClientPagination(rows, LISTINGS_COLLECTIONS_PAGE_SIZE);
  const countLabel = (key: "ready" | "notReady" | "listed", count: number, name: string) =>
    t(`listings.counts.${key}`, { count, formattedCount: count.toLocaleString(i18n.language), name });
  const readyCount = (row: CollectionListingRow) => (
    <ListingCount
      count={row.readyCardCount}
      path={row.readyPath}
      label={countLabel("ready", row.readyCardCount, row.name)}
    />
  );
  const notReadyCount = (row: CollectionListingRow) => (
    <ListingCount
      count={row.notReadyCardCount}
      path={row.notReadyPath}
      label={countLabel("notReady", row.notReadyCardCount, row.name)}
    />
  );
  const listedCount = (row: CollectionListingRow) => (
    <ListingCount
      count={row.listedCardCount}
      path={row.listedPath}
      label={countLabel("listed", row.listedCardCount, row.name)}
    />
  );
  const { canMarkAll } = useMarkReadyToList();
  const markButton = (row: CollectionListingRow) =>
    row.notReadyCardCount > 0 && (
      <MarkReadyToListButton scope={{ collectionGuid: row.guid }} scopeName={row.name} />
    );
  const nameLink = (row: CollectionListingRow) => (
    <Link
      to={collectionViewPath(row.guid)}
      className="block truncate rounded-sm py-1 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {row.name}
    </Link>
  );

  return (
    <section aria-labelledby={LISTINGS_COLLECTIONS_SECTION_ID} className="flex flex-col gap-2">
      <h2 id={LISTINGS_COLLECTIONS_SECTION_ID} tabIndex={-1} className={LISTINGS_SECTION_HEADING_CLASS}>
        {t("listings.collections.heading")}
      </h2>
      {isMobile ? (
        <ul className={MOBILE_LIST_CLASS}>
          {pagination.pageItems.map((row) => (
            <li key={row.guid} className="flex flex-col gap-1 py-2">
              {nameLink(row)}
              <dl className="grid grid-cols-3 gap-x-3 text-sm">
                <div className="flex flex-col">
                  <dt className="text-2xs text-foreground/70">{t("listings.columns.notReady")}</dt>
                  <dd>{notReadyCount(row)}</dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-2xs text-foreground/70">{t("listings.columns.ready")}</dt>
                  <dd>{readyCount(row)}</dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-2xs text-foreground/70">{t("listings.columns.listed")}</dt>
                  <dd>{listedCount(row)}</dd>
                </div>
              </dl>
              {canMarkAll && <div className="pt-1">{markButton(row)}</div>}
            </li>
          ))}
        </ul>
      ) : (
        <Table aria-labelledby={LISTINGS_COLLECTIONS_SECTION_ID}>
          <TableHeader>
            <TableRow>
              <TableHead>{t("listings.columns.collection")}</TableHead>
              <TableHead className="w-40 text-right">{t("listings.columns.notReady")}</TableHead>
              <TableHead className="w-40 text-right">{t("listings.columns.ready")}</TableHead>
              <TableHead className="w-40 text-right">{t("listings.columns.listed")}</TableHead>
              {canMarkAll && <TableHead className="w-44 text-right">{t("listings.columns.actions")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.pageItems.map((row) => (
              <TableRow key={row.guid}>
                <TableCell className="max-w-0">{nameLink(row)}</TableCell>
                <TableCell className="text-right">{notReadyCount(row)}</TableCell>
                <TableCell className="text-right">{readyCount(row)}</TableCell>
                <TableCell className="text-right">{listedCount(row)}</TableCell>
                {canMarkAll && <TableCell className="text-right">{markButton(row)}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <ListPagination alignsEnd pagination={pagination} compact={isMobile} />
    </section>
  );
}
