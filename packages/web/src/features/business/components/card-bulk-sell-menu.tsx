import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useOffersPhonePricing } from "@/features/business/api/use-offers-phone-pricing";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { SetPricesDialog } from "@/features/business/components/set-prices-dialog";
import { useManapoolActions } from "@/features/integrations/api/use-manapool";
import type { CardBulkSellMenuProps } from "@/lib/interfaces/business";
import {
  IconChevronDown,
  IconCloudUpload,
  IconCloudX,
  IconCoin,
  IconLoader2,
  IconTagStarred,
  IconTags,
} from "@tabler/icons-react";
import { setPricesTabsFor } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function CardBulkSellMenuForBusiness({ scanIds, buttonClassName, onMarkReadyToList }: CardBulkSellMenuProps) {
  const { t } = useTranslation("business");
  const { t: tCards } = useTranslation("cards");
  const { access } = useBusinessAccess();
  const manapool = useManapoolActions();
  const offersRepriceTab = useOffersPhonePricing({ onDesktop: true });
  const [isSetPricesOpen, setIsSetPricesOpen] = useState(false);
  const setPricesTabs = setPricesTabsFor(access, offersRepriceTab);
  const isManapoolBusy = manapool.upload.isPending || manapool.remove.isPending;
  if (setPricesTabs.length === 0 && !onMarkReadyToList && !manapool.canUpload) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" disabled={scanIds.length === 0} className={buttonClassName} />}
        >
          {isManapoolBusy ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconCoin />}
          {t("bulkSell.button")}
          <IconChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" side="top">
          {setPricesTabs.length > 0 && (
            <DropdownMenuItem onClick={() => setIsSetPricesOpen(true)}>
              <IconTags />
              {t("setPrices.button")}
            </DropdownMenuItem>
          )}
          {onMarkReadyToList && (
            <DropdownMenuItem onClick={onMarkReadyToList}>
              <IconTagStarred />
              {tCards("listingReadiness.markReady")}
            </DropdownMenuItem>
          )}
          {manapool.canUpload && (
            <>
              {(setPricesTabs.length > 0 || onMarkReadyToList) && <DropdownMenuSeparator />}
              <DropdownMenuItem disabled={isManapoolBusy} onClick={() => manapool.upload.mutate(scanIds)}>
                <IconCloudUpload />
                {manapool.upload.isPending ? t("manapool.uploading") : t("manapool.upload")}
              </DropdownMenuItem>
              <DropdownMenuItem disabled={isManapoolBusy} onClick={() => manapool.remove.mutate(scanIds)}>
                <IconCloudX />
                {manapool.remove.isPending ? t("manapool.removing") : t("manapool.remove")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {setPricesTabs.length > 0 && (
        <SetPricesDialog
          scanIds={scanIds}
          open={isSetPricesOpen}
          onOpenChange={setIsSetPricesOpen}
          tabs={setPricesTabs}
        />
      )}
    </>
  );
}

export function CardBulkSellMenu(props: CardBulkSellMenuProps) {
  const hasBusinessTools = useHasBusinessTools();
  return hasBusinessTools ? <CardBulkSellMenuForBusiness {...props} /> : null;
}
