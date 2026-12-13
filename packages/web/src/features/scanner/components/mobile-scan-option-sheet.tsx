import { MobileListRow } from "@/components/mobile-list-row";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { MobileScanOptionSheetProps } from "@/lib/interfaces/scanner";

export function MobileScanOptionSheet({
  open,
  onOpenChange,
  title,
  description,
  options,
  selectedValue,
  emptyText,
  onSelect,
  footer,
}: MobileScanOptionSheetProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[85dvh]">
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <DrawerTitle className="font-heading text-base font-semibold text-foreground">{title}</DrawerTitle>
          {description && (
            <DrawerDescription className="text-sm text-foreground/70">{description}</DrawerDescription>
          )}
          {options.length === 0 && emptyText && <p className="text-sm text-foreground/70">{emptyText}</p>}
          {options.length > 0 && (
            <div className={MOBILE_LIST_CLASS}>
              {options.map((option) => (
                <MobileListRow
                  key={option.value}
                  label={option.label}
                  description={option.description}
                  leading={option.leading}
                  selected={option.value === selectedValue}
                  onClick={() => {
                    onSelect(option.value);
                    onOpenChange(false);
                  }}
                />
              ))}
            </div>
          )}
          {footer}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
