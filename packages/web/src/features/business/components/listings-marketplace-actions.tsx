import { Button } from "@/components/ui/button";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-stages";
import { useManapoolActions } from "@/features/integrations/api/use-manapool";
import { ManapoolListReadyButton } from "@/features/integrations/components/manapool-list-ready-button";
import { ManapoolOrderImportButton } from "@/features/integrations/components/manapool-order-import-button";
import { MANAPOOL_PICK_IMPORT_PATH, PICK_IMPORT_PATH } from "@/lib/constants/business";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type { MarketplaceListingActionsProps } from "@/lib/interfaces/listings";
import { MANAPOOL_MARKETPLACE_KEY } from "@magic-vault/shared";
import { IconExternalLink, IconLink, IconLoader2, IconPackageImport, IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function ListingsMarketplaceActions({ row }: MarketplaceListingActionsProps) {
  const { t } = useTranslation("business");
  const { access } = useBusinessAccess();
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const { canUpload, canImportOrders, checkListings } = useManapoolActions();
  const { marketplace, status } = row;
  const isManapool = marketplace.key === MANAPOOL_MARKETPLACE_KEY;
  const importsManapoolFile = isManapool && !canImportOrders && isWorkflowEnabled;
  const importsOrderFile = marketplace.integration.orderImport === "fileImport" || importsManapoolFile;
  return (
    <div className="flex flex-wrap items-center gap-1.5 md:flex-nowrap md:justify-end">
      {isManapool && <ManapoolListReadyButton readyCardCount={row.readyCardCount} />}
      {isManapool && canUpload && (
        <Button variant="outline" disabled={checkListings.isPending} onClick={() => checkListings.mutate()}>
          {checkListings.isPending ? (
            <IconLoader2 className="animate-spin motion-reduce:animate-none" />
          ) : (
            <IconRefresh />
          )}
          {checkListings.isPending ? t("manapool.checkingListings") : t("manapool.checkListings")}
        </Button>
      )}
      {isManapool && status?.isLinked === false && access?.canManageSettings && (
        <Button variant="outline" nativeButton={false} render={<Link to={SETTINGS_PATHS.integrations} />}>
          <IconLink />
          {t("listings.actions.link", { marketplace: marketplace.name })}
        </Button>
      )}
      {marketplace.integration.listing === "chromeExtension" && IS_HOSTED_INSTANCE && (
        <Button
          variant="outline"
          nativeButton={false}
          render={<a href={MARKETING_PAGE_PATHS.chromeExtension} target="_blank" rel="noreferrer" />}
        >
          {t("listings.actions.chromeExtension")}
          <IconExternalLink />
        </Button>
      )}
      {isManapool && <ManapoolOrderImportButton isCompact={false} />}
      {importsOrderFile && access?.canFulfilOrders && (
        <Button
          variant="outline"
          nativeButton={false}
          aria-label={t("listings.actions.importOrdersFrom", { marketplace: marketplace.name })}
          render={<Link to={importsManapoolFile ? MANAPOOL_PICK_IMPORT_PATH : PICK_IMPORT_PATH} />}
        >
          <IconPackageImport />
          {t("listings.actions.importOrders")}
        </Button>
      )}
    </div>
  );
}
