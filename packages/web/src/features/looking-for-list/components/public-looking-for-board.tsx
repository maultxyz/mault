import { LoadingResults } from "@/components/loading-results";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { publicLookingForPageQueryOptions } from "@/features/looking-for-list/api/looking-for-list";
import { LookingForCardTable } from "@/features/looking-for-list/components/looking-for-card-table";
import { LookingForListToolbar } from "@/features/looking-for-list/components/looking-for-list-toolbar";
import { LookingForMostWantedTile } from "@/features/looking-for-list/components/looking-for-most-wanted-tile";
import { LookingForOfferToggle } from "@/features/looking-for-list/components/looking-for-offer-toggle";
import {
  LOOKING_FOR_MOST_WANTED_GRID_CLASS,
  LOOKING_FOR_TABLE_SKELETON_COLUMNS,
} from "@/lib/constants/looking-for-list";
import type { PublicLookingForBoardProps } from "@/lib/interfaces/looking-for-list";
import { toServerPagination } from "@/lib/pagination";
import { useTradeOfferContext } from "@/lib/trade-offer-context";
import {
  DEFAULT_LOOKING_FOR_CARDS_REQUEST,
  lookingForCardKey,
  lookingForListedCount,
  type LookingForCardsRequest,
} from "@magic-vault/shared";
import { IconSearch } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function PublicLookingForBoard({ source, overview }: PublicLookingForBoardProps) {
  const { t } = useTranslation("cards");
  const mostWantedHeadingId = useId();
  const listHeadingId = useId();
  const listRef = useRef<HTMLElement>(null);
  const takesOffers = useTradeOfferContext() !== null;
  const [request, setRequest] = useState<LookingForCardsRequest>(DEFAULT_LOOKING_FOR_CARDS_REQUEST);
  const listedCount = lookingForListedCount(overview.games);
  const page = useQuery({
    ...publicLookingForPageQueryOptions(source, request),
    enabled: listedCount > 0,
  });
  const cards = page.data?.items ?? [];
  const pagination = toServerPagination(page.data, (nextPage) => {
    setRequest({ ...request, page: nextPage });
    listRef.current?.scrollIntoView({ block: "start" });
  });

  return (
    <div className="flex flex-col gap-6 md:gap-4">
      {overview.mostWanted.length > 0 && (
        <section aria-labelledby={mostWantedHeadingId} className="flex flex-col gap-3 md:gap-2">
          <div className="flex flex-col">
            <h2 id={mostWantedHeadingId} className="font-heading text-sm font-semibold">
              {t("lookingFor.mostWanted")}
            </h2>
            <p className="text-xs text-foreground/70">
              {t(takesOffers ? "lookingFor.offerHint" : "lookingFor.mostWantedDescription")}
            </p>
          </div>
          <ol className={LOOKING_FOR_MOST_WANTED_GRID_CLASS}>
            {overview.mostWanted.map((card) => (
              <LookingForMostWantedTile key={lookingForCardKey(card)} card={card}>
                <LookingForOfferToggle card={card} />
              </LookingForMostWantedTile>
            ))}
          </ol>
        </section>
      )}
      {listedCount > 0 && (
        <section
          ref={listRef}
          aria-labelledby={listHeadingId}
          className="flex scroll-mt-4 flex-col gap-3 md:gap-2"
        >
          <h2
            id={listHeadingId}
            className="flex items-baseline gap-2 font-heading text-sm font-semibold"
          >
            {t(overview.mostWanted.length > 0 ? "lookingFor.list.heading" : "lookingFor.heading")}
            <span className="text-xs font-normal text-foreground/70 tabular-nums">
              {t("lookingFor.list.count", { count: listedCount })}
            </span>
          </h2>
          <LookingForListToolbar request={request} games={overview.games} onChange={setRequest} />
          <p role="status" className="sr-only">
            {page.data && !page.isPlaceholderData && request.search
              ? t("lookingFor.list.found", { count: page.data.total })
              : ""}
          </p>
          {page.isError && !page.data ? (
            <LoadErrorCallout
              message={t("lookingFor.list.loadFailed")}
              onRetry={() => void page.refetch()}
            />
          ) : page.isPending ? (
            <SkeletonStatus>
              <TableSkeleton columns={LOOKING_FOR_TABLE_SKELETON_COLUMNS} rowClassName="min-h-14" />
            </SkeletonStatus>
          ) : cards.length === 0 ? (
            <EmptyState size="compact" icon={IconSearch} title={t("lookingFor.list.noResults")} />
          ) : (
            <LoadingResults isLoading={page.isPlaceholderData}>
              <LookingForCardTable
                cards={cards}
                games={overview.games}
                renderActions={
                  takesOffers ? (card) => <LookingForOfferToggle card={card} /> : undefined
                }
              />
            </LoadingResults>
          )}
          <ListPagination pagination={pagination} />
        </section>
      )}
    </div>
  );
}
