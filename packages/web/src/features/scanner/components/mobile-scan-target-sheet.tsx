import { MobileListRow } from "@/components/mobile-list-row";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { MobileScanBuyRow } from "@/features/business/components/mobile-scan-buy-row";
import { useCollections } from "@/features/collections/api/use-collections";
import { useScanRemoval } from "@/features/scanner/api/use-scan-removal";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { MobileScanTargetSheetProps } from "@/lib/interfaces/scanner";
import { IconAlbum, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileScanTargetSheet({
  open,
  onOpenChange,
  canChangeCollection,
  isRunning,
  onChooseCollection,
  onOpenRemovalQueue,
}: MobileScanTargetSheetProps) {
  const { t } = useTranslation("scanner");
  const { activeCollection } = useCollections();
  const { queuedCount, isRemoveModeActive } = useScanRemoval();

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[85dvh]">
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <DrawerTitle className="font-heading text-base font-semibold text-foreground">
            {t("mobileScan.target.title")}
          </DrawerTitle>
          <div className={MOBILE_LIST_CLASS}>
            <MobileListRow
              icon={<IconAlbum />}
              label={t("mobileScan.target.collection")}
              value={activeCollection?.name ?? t("mobileScan.chooseCollection")}
              disabled={!canChangeCollection}
              onClick={onChooseCollection}
            />
            {isRemoveModeActive && (
              <MobileListRow
                icon={<IconTrash />}
                label={t("mobileScan.target.removalQueue")}
                value={t("scanRemoval.queuedCount", { count: queuedCount })}
                onClick={onOpenRemovalQueue}
              />
            )}
            {activeCollection && (
              <MobileScanBuyRow
                collectionGuid={activeCollection.guid}
                isRunning={isRunning}
                isRemoveModeActive={isRemoveModeActive}
              />
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
