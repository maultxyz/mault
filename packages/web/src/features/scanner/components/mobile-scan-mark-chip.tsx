import { MOBILE_SCAN_ACTION_CLASS } from "@/lib/constants/scanner";
import type { MobileScanMarkChipProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { IconCheck } from "@tabler/icons-react";

export function MobileScanMarkChip({
  label,
  accessibleName,
  isSelected,
  onSelect,
}: MobileScanMarkChipProps) {
  return (
    <button
      type="button"
      aria-label={accessibleName}
      aria-pressed={isSelected}
      onClick={onSelect}
      className={cn(
        MOBILE_SCAN_ACTION_CLASS,
        isSelected && "bg-white text-black active:bg-white/90",
      )}
    >
      {isSelected && <IconCheck aria-hidden className="size-4" />}
      {label}
    </button>
  );
}
