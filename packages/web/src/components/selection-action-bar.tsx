import { Button } from "@/components/ui/button";
import { SELECTION_ACTION_BAR_BUTTON_CLASS } from "@/lib/constants/card-grid";
import type { SelectionActionBarProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { HotkeyHint } from "@/components/hotkey-hint";
import { IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function SelectionActionBar({
  selectedCount,
  selectionLabel,
  onClear,
  onSelectAll,
  selectAllLabel,
  isSelectingAll = false,
  children,
  className,
}: SelectionActionBarProps) {
  const { t } = useTranslation("cards");

  return (
    <div
      className={cn(
        "sticky bottom-4 z-50 mx-3 mb-4 flex shrink-0 flex-col items-stretch gap-1.5 rounded-lg bg-foreground p-1.5 text-xs text-background shadow-popover ring-1 ring-border animate-in fade-in-0 slide-in-from-bottom-4 duration-150 motion-reduce:animate-none md:mx-auto md:w-fit md:max-w-full md:flex-row md:items-center md:gap-3 md:pl-3",
        className,
      )}
    >
      <span role="status" className="shrink-0 px-1.5 pt-0.5 font-medium md:p-0">
        {selectionLabel ?? t("cardGrid.cardsSelected", { count: selectedCount })}
      </span>
      <div className="-m-0.5 flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-w-0 gap-1.5 overflow-x-auto overscroll-x-contain p-0.5 *:shrink-0 max-md:*:grow">
        <Button
          variant="ghost"
          className={SELECTION_ACTION_BAR_BUTTON_CLASS}
          onClick={onClear}
        >
          {t("cardGrid.clear")}
        </Button>
        {onSelectAll && (
          <Button
            variant="ghost"
            className={SELECTION_ACTION_BAR_BUTTON_CLASS}
            disabled={isSelectingAll}
            onClick={onSelectAll}
          >
            {isSelectingAll && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
            {selectAllLabel ?? t("cardGrid.selectAll")}
            <HotkeyHint id="selectAll" />
          </Button>
        )}
        {children}
      </div>
    </div>
  );
}
