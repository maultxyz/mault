import { CardFilterRadioGroup } from "@/components/card-filter-groups";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { StatGroup } from "@/components/stat-group";
import { Button } from "@/components/ui/button";
import { setCompletionPageQueryOptions } from "@/features/set-completion/api/set-completion";
import { useSetCompletionParams } from "@/features/set-completion/api/use-set-completion-params";
import { SetCompletionFilterButton } from "@/features/set-completion/components/set-completion-filter-button";
import { SetCompletionFilterSelect } from "@/features/set-completion/components/set-completion-filter-select";
import { SetCompletionGoalSelect } from "@/features/set-completion/components/set-completion-goal-select";
import { SetCompletionListSkeleton } from "@/features/set-completion/components/set-completion-list-skeleton";
import { SetCompletionRow } from "@/features/set-completion/components/set-completion-row";
import { SetCompletionTile } from "@/features/set-completion/components/set-completion-tile";
import { SetCompletionToolbar } from "@/features/set-completion/components/set-completion-toolbar";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { COLLECTIONS_GRID_CLASS } from "@/lib/constants/collections";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import {
  SET_COMPLETION_SEARCH_PARAM,
  SET_COMPLETION_SORT_PARAM,
  SET_COMPLETION_STATUS_PARAM,
} from "@/lib/constants/set-completion";
import type { SetCompletionListProps } from "@/lib/interfaces/set-completion";
import { toServerPagination } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import {
  completionPercent,
  formatCompletionPercent,
  SET_COMPLETION_SORTS,
  SET_COMPLETION_STATUSES,
} from "@magic-vault/shared";
import { IconAlbum, IconCards, IconCircleCheck, IconProgress, IconSearchOff } from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

export function SetCompletionList({ scope, collectionSelect }: SetCompletionListProps) {
  const { t, i18n } = useTranslation("collections");
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const listTop = useRef<HTMLDivElement>(null);
  const { page, setPage, goal, listQuery, setParam, clearFilters, clearSearchAndFilters } = useSetCompletionParams();
  const {
    data: setPageData,
    isError,
    isPlaceholderData,
    refetch,
  } = useQuery(setCompletionPageQueryOptions(scope, listQuery, page));

  if (!setPageData) {
    return (
      <>
        {collectionSelect}
        {isError ? (
          <LoadErrorCallout message={t("setCompletion.loadFailed")} onRetry={() => void refetch()} />
        ) : (
          <SetCompletionListSkeleton />
        )}
      </>
    );
  }
  const { items: sets, total, totals } = setPageData;
  if (totals.setCount === 0) {
    return (
      <>
        {collectionSelect}
        <EmptyState
          icon={IconCards}
          title={t("setCompletion.noSetsTitle")}
          description={t("setCompletion.noSetsDescription")}
        />
      </>
    );
  }

  const pagination = toServerPagination(setPageData, (nextPage) => {
    setPage(nextPage);
    listTop.current?.scrollIntoView({ block: "start" });
  });
  const SetItem = isMobile ? SetCompletionRow : SetCompletionTile;
  return (
    <>
      <SetCompletionToolbar
        search={listQuery.search}
        searchLabel={t("setCompletion.searchSets")}
        onSearchChange={(search) => setParam(SET_COMPLETION_SEARCH_PARAM, search || null)}
      >
        <SetCompletionFilterButton activeFilterCount={listQuery.status === "all" ? 0 : 1} onClear={clearFilters}>
          <CardFilterRadioGroup
            legend={t("setCompletion.show")}
            name={SET_COMPLETION_STATUS_PARAM}
            value={listQuery.status}
            onChange={(status) => setParam(SET_COMPLETION_STATUS_PARAM, status === "all" ? null : status)}
            options={SET_COMPLETION_STATUSES.map((status) => ({
              key: status,
              label: t(`setCompletion.status.${status}`),
            }))}
          />
        </SetCompletionFilterButton>
        <SetCompletionGoalSelect playsetSize={setPageData.playsetSize} />
        <SetCompletionFilterSelect
          label={t("setCompletion.sortBy")}
          value={listQuery.sort}
          options={SET_COMPLETION_SORTS.map((sort) => ({ value: sort, label: t(`setCompletion.sort.${sort}`) }))}
          onChange={(sort) => setParam(SET_COMPLETION_SORT_PARAM, sort)}
        />
      </SetCompletionToolbar>
      {collectionSelect}
      <StatGroup
        heading={t("setCompletion.title")}
        isHeadingHidden
        isCompactOnPhones
        gridClassName="grid-cols-3"
        tiles={[
          {
            key: "cards",
            icon: IconAlbum,
            label: t("setCompletion.stats.cardsOwned"),
            value: totals.ownedCardCount,
            detail: t("setCompletion.stats.cardsOwnedDetail", {
              percent: formatCompletionPercent(
                completionPercent(totals.ownedCardCount, totals.cardCount),
                i18n.language,
              ),
              total: new Intl.NumberFormat(i18n.language).format(totals.cardCount),
            }),
          },
          {
            key: "started",
            icon: IconProgress,
            label: t("setCompletion.status.started"),
            value: totals.startedCount,
            detail: t("setCompletion.stats.ofSets", { count: totals.setCount }),
            onClick: () => setParam(SET_COMPLETION_STATUS_PARAM, "started"),
          },
          {
            key: "complete",
            icon: IconCircleCheck,
            label: t("setCompletion.status.complete"),
            value: totals.completeCount,
            detail: t("setCompletion.stats.ofSets", { count: totals.setCount }),
            onClick: () => setParam(SET_COMPLETION_STATUS_PARAM, "complete"),
          },
        ]}
      />
      <div ref={listTop}>
        <p role="status" className="text-xs text-foreground/70 tabular-nums">
          {t("setCompletion.shownSets", { count: total })}
        </p>
      </div>
      {isError && (
        <LoadErrorCallout message={t("setCompletion.loadFailed")} onRetry={() => void refetch()} />
      )}
      {total === 0 ? (
        <EmptyState
          icon={IconSearchOff}
          title={t("setCompletion.noMatches")}
          action={
            <Button variant="outline" onClick={clearSearchAndFilters}>
              {t("setCompletion.clearFilters")}
            </Button>
          }
        />
      ) : (
        <>
          <ul
            aria-busy={isPlaceholderData}
            className={cn(
              isMobile ? MOBILE_LIST_CLASS : COLLECTIONS_GRID_CLASS,
              "transition-opacity motion-reduce:transition-none",
              isPlaceholderData && "opacity-60",
            )}
          >
            {sets.map((set) => (
              <SetItem key={set.code} set={set} scope={scope} goal={goal} />
            ))}
          </ul>
          <ListPagination
            pagination={pagination}
            onPageIntent={(nextPage) =>
              void queryClient.prefetchQuery(setCompletionPageQueryOptions(scope, listQuery, nextPage))
            }
          />
        </>
      )}
    </>
  );
}
