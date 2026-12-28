import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PlanNotice } from "@/components/plan-notice";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useShopCatalogs } from "@/features/business/api/use-shop-catalogs";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { ShopCatalogLinkDialog } from "@/features/business/components/shop-catalog-link-dialog";
import { ShopCatalogList } from "@/features/business/components/shop-catalog-list";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_CATALOGS_VIEW,
  RESERVATIONS_PATH,
  SHOP_CATALOG_LINK_PARAM,
  SHOP_CATALOG_NEW_PATH,
  SHOP_CATALOG_SKELETON_ROWS,
} from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { SHOP_CATALOGS_SKELETON_COLUMNS } from "@/lib/constants/shop-catalogs";
import { cn } from "@/lib/utils";
import { IconBookmark, IconBuildingStore, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";

export function ShopCatalogsPage() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const { catalogs, canManage, isLocked, isLoading, isError, refetch, resetLink } = useShopCatalogs();
  const { data: overview } = useQuery(businessOverviewQueryOptions(orgId));
  const [searchParams, setSearchParams] = useSearchParams();
  const linkTargetGuid = searchParams.get(SHOP_CATALOG_LINK_PARAM);
  const linkTarget = catalogs.find((catalog) => catalog.guid === linkTargetGuid) ?? null;
  const reservedCardsToPull = overview?.reservations?.toPull ?? 0;
  const description = t("shopCatalogs.description");
  const setLinkTargetGuid = (guid: string | null) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (guid) next.set(SHOP_CATALOG_LINK_PARAM, guid);
        else next.delete(SHOP_CATALOG_LINK_PARAM);
        return next;
      },
      { replace: true },
    );
  const newCatalogButton = canManage && !isLocked && (
    <Button nativeButton={false} render={<Link to={SHOP_CATALOG_NEW_PATH} />}>
      <IconPlus />
      {t("shopCatalogs.add")}
    </Button>
  );
  const headerAction = catalogs.length > 0 ? newCatalogButton : null;

  const content =
    access && !access.canManageCatalogs ? (
      <Callout variant="info">{t("shopCatalogs.managersOnly")}</Callout>
    ) : isError ? (
      <LoadErrorCallout message={t("shopCatalogs.loadFailed")} onRetry={() => void refetch()} />
    ) : isLoading || !access ? (
      isMobile ? (
        <MobileListSkeleton rows={SHOP_CATALOG_SKELETON_ROWS} rowClassName="py-3" />
      ) : (
        <SkeletonStatus>
          <TableSkeleton
            columns={SHOP_CATALOGS_SKELETON_COLUMNS}
            rows={SHOP_CATALOG_SKELETON_ROWS}
            rowClassName="min-h-11"
          />
        </SkeletonStatus>
      )
    ) : (
      <>
        {isLocked && <PlanNotice message={t("shopCatalogs.upgrade")} linkLabel={t("upgrade.link")} />}
        {reservedCardsToPull > 0 && (
          <BusinessNextStep
            icon={IconBookmark}
            title={t("shopCatalogs.reservationsWaiting.title", { count: reservedCardsToPull })}
            description={t("shopCatalogs.reservationsWaiting.description")}
            to={RESERVATIONS_PATH}
            actionLabel={t("shopCatalogs.reservationsWaiting.action")}
          />
        )}
        {catalogs.length > 0 ? (
          <ShopCatalogList
            catalogs={catalogs}
            isLocked={isLocked}
            onShowLink={(catalog) => setLinkTargetGuid(catalog.guid)}
          />
        ) : (
          <EmptyState
            icon={IconBuildingStore}
            title={t("shopCatalogs.empty")}
            description={t("shopCatalogs.emptyDescription")}
            action={newCatalogButton}
          />
        )}
        <p className="text-sm text-foreground/70">
          {!isMobile && `${t("shopCatalogs.profilePageQuestion")} `}
          <Link
            to={SETTINGS_PATHS.profile}
            className="font-medium text-primary underline underline-offset-4"
          >
            {t("shopCatalogs.editProfilePage")}
          </Link>
        </p>
      </>
    );

  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader title={t("views.catalogs")} subtitle={description} actions={headerAction}>
          <BusinessMobileSectionTabs view={BUSINESS_CATALOGS_VIEW} />
        </MobilePageHeader>
      ) : (
        <BusinessPageHeader view={BUSINESS_CATALOGS_VIEW} description={description} actions={headerAction} />
      )}
      <div className="flex w-full flex-col gap-4 p-4 md:gap-3 md:px-3 md:py-2">{content}</div>
      <ShopCatalogLinkDialog
        catalog={linkTarget}
        onOpenChange={(open) => {
          if (!open) setLinkTargetGuid(null);
        }}
        isResetting={resetLink.isPending}
        onResetLink={(catalog) => resetLink.mutate(catalog.guid)}
      />
    </div>
  );
}
