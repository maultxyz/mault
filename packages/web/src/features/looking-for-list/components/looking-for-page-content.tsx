import { Callout } from "@/components/callout";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/features/companies/api/use-organization";
import { LibraryPageHeader } from "@/features/library/components/library-page-header";
import { LibraryViewTabs } from "@/features/library/components/library-view-tabs";
import { lookingForOverviewQueryOptions } from "@/features/looking-for-list/api/looking-for-list";
import { useLookingForChanges } from "@/features/looking-for-list/api/use-looking-for-changes";
import { LookingForAddDialog } from "@/features/looking-for-list/components/looking-for-add-dialog";
import { LookingForListedSection } from "@/features/looking-for-list/components/looking-for-listed-section";
import { LookingForMostWantedSection } from "@/features/looking-for-list/components/looking-for-most-wanted-section";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  LOOKING_FOR_IMPORT_PATH,
  LOOKING_FOR_MOST_WANTED_GRID_CLASS,
  LOOKING_FOR_MOST_WANTED_SKELETON_COUNT,
  LOOKING_FOR_TABLE_SKELETON_COLUMNS,
} from "@/lib/constants/looking-for-list";
import {
  MOBILE_ICON_BUTTON_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
  MOBILE_PAGE_BODY_CLASS,
} from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { IconFileUpload, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LookingForPageContent() {
  const { t } = useTranslation("cards");
  const { t: tHome } = useTranslation("home");
  const isMobile = useIsMobile();
  const { activeOrg } = useOrg();
  const overviewQuery = useQuery(lookingForOverviewQueryOptions(activeOrg?.id));
  const overview = overviewQuery.data;
  const changes = useLookingForChanges();
  const [isAdding, setIsAdding] = useState(false);
  const canEdit = overview?.canEdit ?? false;
  const mostWanted = overview?.mostWanted ?? [];

  const content = overview ? (
    <>
      {!canEdit && <Callout variant="info">{t("lookingFor.manage.errors.forbidden")}</Callout>}
      <LookingForMostWantedSection
        cards={mostWanted}
        canEdit={canEdit}
        onChange={changes.changeMostWanted}
        onAddCards={() => setIsAdding(true)}
      />
      <LookingForListedSection
        key={activeOrg?.id}
        games={overview.games}
        canEdit={canEdit}
        onAddCards={() => setIsAdding(true)}
        onRemove={changes.remove}
        onMarkMostWanted={(cards) => changes.changeMostWanted([...mostWanted, ...cards])}
      />
      <LookingForAddDialog
        open={isAdding}
        onOpenChange={setIsAdding}
        mostWanted={mostWanted}
        onAdd={changes.add}
        onToggleMostWanted={(card) => changes.toggleMostWanted(card, mostWanted)}
      />
    </>
  ) : overviewQuery.isError ? (
    <LoadErrorCallout
      message={t("lookingFor.manage.errors.loadFailed")}
      onRetry={() => void overviewQuery.refetch()}
    />
  ) : (
    <SkeletonStatus>
      <div className="flex flex-col gap-5 md:gap-4">
        <div className={LOOKING_FOR_MOST_WANTED_GRID_CLASS}>
          {Array.from({ length: LOOKING_FOR_MOST_WANTED_SKELETON_COUNT }, (_, index) => (
            <Skeleton key={index} className="aspect-[2.5/4.2] w-full rounded-card" />
          ))}
        </div>
        <TableSkeleton columns={LOOKING_FOR_TABLE_SKELETON_COLUMNS} rowClassName="min-h-14" />
      </div>
    </SkeletonStatus>
  );

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={tHome("library.title")}
          actions={
            canEdit && (
              <>
                <Button
                  variant="outline"
                  size="icon"
                  className={MOBILE_ICON_BUTTON_CLASS}
                  aria-label={t("lookingFor.import.button")}
                  nativeButton={false}
                  render={<Link to={LOOKING_FOR_IMPORT_PATH} />}
                >
                  <IconFileUpload />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className={MOBILE_ICON_BUTTON_CLASS}
                  aria-label={t("lookingFor.manage.addCards")}
                  onClick={() => setIsAdding(true)}
                >
                  <IconPlus />
                </Button>
              </>
            )
          }
        >
          <LibraryViewTabs value="lookingFor" />
        </MobilePageHeader>
        <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
          <div className={MOBILE_PAGE_BODY_CLASS}>{content}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <LibraryPageHeader
        view="lookingFor"
        description={t("lookingFor.manage.description")}
        actions={
          canEdit && (
            <>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link to={LOOKING_FOR_IMPORT_PATH} />}
              >
                <IconFileUpload />
                {t("lookingFor.import.button")}
              </Button>
              <Button onClick={() => setIsAdding(true)}>
                <IconPlus />
                {t("lookingFor.manage.addCards")}
              </Button>
            </>
          )
        }
      />
      <div className="flex w-full flex-col gap-4 px-3 py-2">{content}</div>
    </div>
  );
}
