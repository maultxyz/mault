import { MobileListRow } from "@/components/mobile-list-row";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { CameraFocusControl } from "@/features/scanner/components/camera-focus-control";
import { CameraZoomControl } from "@/features/scanner/components/camera-zoom-control";
import { CALIBRATE_CAMERA_PATH, MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { MobileCameraTuningSheetProps } from "@/lib/interfaces/scanner";
import { IconTestPipe } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileCameraTuningSheet({
  open,
  onOpenChange,
  canCheckPrinting,
}: MobileCameraTuningSheetProps) {
  const { t } = useTranslation("scanner");

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[50dvh]">
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <DrawerTitle className="font-heading text-base font-semibold text-foreground">
            {t("mobileScan.cameraTuning")}
          </DrawerTitle>
          <CameraZoomControl />
          <CameraFocusControl />
          {canCheckPrinting && (
            <div className={MOBILE_LIST_CLASS}>
              <MobileListRow
                icon={<IconTestPipe />}
                label={t("mobileScan.checkPrinting")}
                to={CALIBRATE_CAMERA_PATH}
              />
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
