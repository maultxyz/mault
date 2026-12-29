import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { SetCompletionFilterButtonProps } from "@/lib/interfaces/set-completion";
import { IconAdjustmentsHorizontal } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function SetCompletionFilterButton({ activeFilterCount, onClear, children }: SetCompletionFilterButtonProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const heading = t("publicBrowse.filtersHeading");

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button variant={activeFilterCount > 0 ? "outline-selected" : "outline"} className="shrink-0">
          <IconAdjustmentsHorizontal />
          {activeFilterCount > 0 ? t("publicBrowse.filtersWithCount", { count: activeFilterCount }) : heading}
        </Button>
      </DrawerTrigger>
      <DrawerContent className="min-h-0">
        <DrawerHeader>
          <DrawerTitle>{heading}</DrawerTitle>
        </DrawerHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-2 md:gap-3">{children}</div>
        <DrawerFooter className="pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {activeFilterCount > 0 && (
            <Button variant="outline" onClick={onClear}>
              {t("cardFilterPopover.resetFilters")}
            </Button>
          )}
          <DrawerClose asChild>
            <Button>{t("cardToolbar.done")}</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
