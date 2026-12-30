import { LoadingResults } from "@/components/loading-results";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MissingPrice } from "@/components/missing-price";
import { SelectionActionBar } from "@/components/selection-action-bar";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { useOrg } from "@/features/companies/api/use-organization";
import { lookingForCardsPageQueryOptions } from "@/features/looking-for-list/api/looking-for-list";
import { LookingForCardTable } from "@/features/looking-for-list/components/looking-for-card-table";
import { LookingForListToolbar } from "@/features/looking-for-list/components/looking-for-list-toolbar";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  SELECTION_ACTION_BAR_BUTTON_CLASS,
  SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS,
} from "@/lib/constants/card-grid";
import { LOOKING_FOR_TABLE_SKELETON_COLUMNS } from "@/lib/constants/looking-for-list";
import type { LookingForListedSectionProps } from "@/lib/interfaces/looking-for-list";
import { toServerPagination } from "@/lib/pagination";
import {
  DEFAULT_LOOKING_FOR_CARDS_REQUEST,
  lookingForCardKey,
  lookingForListedCount,
  type LookingForCardsRequest,
  type LookingForManagedCard,
} from "@magic-vault/shared";
import { IconCards, IconPlus, IconSearch, IconStar, IconTrash } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function LookingForListedSection({
  games,
  canEdit,
  onAddCards,
  onRemove,
  onMarkMostWanted,
}: LookingForListedSectionProps) {
  const { t, i18n } = useTranslation("cards");
  const { format } = usePriceSource();
  const { activeOrg } = useOrg();
  const isMobile = useIsMobile();
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const [request, setRequest] = useState<LookingForCardsRequest>(DEFAULT_LOOKING_FOR_CARDS_REQUEST);
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<string>>(new Set());
  const page = useQuery(lookingForCardsPageQueryOptions(activeOrg?.id, request));
  const cards = page.data?.items ?? [];
  const selectedCards = cards.filter((card) => selectedKeys.has(lookingForCardKey(card)));
  const listedCount = lookingForListedCount(games);
  const isFiltered = request.search !== "" || request.gameKey !== null;
  const dateFormat = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });

  const changeRequest = (next: LookingForCardsRequest) => {
    setSelectedKeys(new Set());
    setRequest(next);
  };
  const changePage = (nextPage: number) => {
    changeRequest({ ...request, page: nextPage });
    sectionRef.current?.scrollIntoView({ block: "start" });
  };
  const pagination = toServerPagination(page.data, changePage);
  if (page.data && !page.isPlaceholderData && request.page > pagination.pageCount) {
    setRequest({ ...request, page: pagination.pageCount });
  }

  const toggle = (card: LookingForManagedCard) =>
    setSelectedKeys((current) => {
      const next = new Set(current);
      const key = lookingForCardKey(card);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const clearSelection = () => setSelectedKeys(new Set());
  const selectAll = () => setSelectedKeys(new Set(cards.map(lookingForCardKey)));

  return (
    <section
      ref={sectionRef}
      aria-labelledby={headingId}
      className="flex scroll-mt-24 flex-col gap-3 md:gap-2"
    >
      <div className="flex flex-col">
        <h2 id={headingId} className="flex items-baseline gap-2 font-heading text-sm font-semibold">
          {t("lookingFor.list.heading")}
          <span className="text-xs font-normal text-foreground/70 tabular-nums">
            {t("lookingFor.list.count", { count: listedCount })}
          </span>
        </h2>
        <p className="text-xs text-foreground/70">{t("lookingFor.manage.listDescription")}</p>
      </div>
      {(listedCount > 0 || isFiltered) && (
        <LookingForListToolbar request={request} games={games} onChange={changeRequest} />
      )}
      <p role="status" className="sr-only">
        {page.data && isFiltered && !page.isPlaceholderData
          ? t("lookingFor.list.found", { count: page.data.total })
          : ""}
      </p>
      {page.isError && !page.data ? (
        <LoadErrorCallout
          message={t("lookingFor.manage.errors.loadFailed")}
          onRetry={() => void page.refetch()}
        />
      ) : page.isPending ? (
        <SkeletonStatus>
          <TableSkeleton columns={LOOKING_FOR_TABLE_SKELETON_COLUMNS} rowClassName="min-h-14" />
        </SkeletonStatus>
      ) : cards.length === 0 ? (
        <EmptyState
          size="compact"
          icon={isFiltered ? IconSearch : IconCards}
          className="rounded-card border bg-card"
          title={t(isFiltered ? "lookingFor.list.noResults" : "lookingFor.manage.listEmpty")}
          action={
            canEdit && !isFiltered ? (
              <Button onClick={onAddCards}>
                <IconPlus />
                {t("lookingFor.manage.addCards")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <LoadingResults isLoading={page.isPlaceholderData}>
          <LookingForCardTable
            cards={cards}
            games={games}
            columns={[
              {
                key: "price",
                label: t("scannedCardTable.price"),
                alignsEnd: true,
                render: (card) =>
                  card.marketPrice === null ? <MissingPrice /> : format(card.marketPrice),
              },
              {
                key: "added",
                label: t("lookingFor.list.added"),
                alignsEnd: true,
                render: (card) => dateFormat.format(new Date(card.addedAt)),
              },
            ]}
            selection={
              canEdit && !isMobile
                ? {
                    isSelected: (card) => selectedKeys.has(lookingForCardKey(card)),
                    onToggle: toggle,
                    onToggleAll: () =>
                      selectedCards.length === cards.length ? clearSelection() : selectAll(),
                  }
                : undefined
            }
            renderActions={
              canEdit
                ? (card) => (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("lookingFor.manage.markMostWanted", { name: card.name })}
                        title={t("lookingFor.manage.markMostWanted", { name: card.name })}
                        onClick={() => onMarkMostWanted([card])}
                      >
                        <IconStar />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("lookingFor.manage.removeCard", { name: card.name })}
                        title={t("lookingFor.manage.removeCard", { name: card.name })}
                        onClick={() => onRemove([card])}
                      >
                        <IconTrash />
                      </Button>
                    </>
                  )
                : undefined
            }
          />
        </LoadingResults>
      )}
      <ListPagination
        pagination={pagination}
        pageSize={request.pageSize}
        onPageSizeChange={(pageSize) => changeRequest({ ...request, pageSize, page: 1 })}
      />
      {selectedCards.length > 0 && (
        <SelectionActionBar
          selectedCount={selectedCards.length}
          onClear={clearSelection}
          onSelectAll={selectedCards.length < cards.length ? selectAll : undefined}
        >
          <Button
            variant="ghost"
            className={SELECTION_ACTION_BAR_BUTTON_CLASS}
            onClick={() => onMarkMostWanted(selectedCards)}
          >
            <IconStar />
            {t("lookingFor.mostWanted")}
          </Button>
          <Button
            variant="destructive"
            className={SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS}
            onClick={() => {
              onRemove(selectedCards);
              clearSelection();
            }}
          >
            <IconTrash />
            {t("lookingFor.manage.remove")}
          </Button>
        </SelectionActionBar>
      )}
    </section>
  );
}
