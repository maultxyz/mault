import { Button } from "@/components/ui/button";
import {
  MOBILE_FILTER_CHIP_ACTIVE_CLASS,
  MOBILE_FILTER_CHIP_CLASS,
  MOBILE_FILTER_CHIP_IDLE_CLASS,
} from "@/lib/constants/nav";
import type { MobileFilterChipProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";

export function MobileFilterChip({ label, isSelected, onToggle }: MobileFilterChipProps) {
  return (
    <Button
      variant="ghost"
      aria-pressed={isSelected}
      className={cn(
        MOBILE_FILTER_CHIP_CLASS,
        isSelected ? MOBILE_FILTER_CHIP_ACTIVE_CLASS : MOBILE_FILTER_CHIP_IDLE_CLASS,
      )}
      onClick={onToggle}
    >
      {label}
    </Button>
  );
}
