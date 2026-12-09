import { CARD_ATTRIBUTE_CHIP_CLASS } from "@/lib/constants/cards";
import type { CardAttributeChipProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { IconSelector } from "@tabler/icons-react";

export function CardAttributeChip({
  label,
  accessibleName,
  icon,
  className,
  disabled = false,
  onClick,
}: CardAttributeChipProps) {
  const chipClassName = cn(CARD_ATTRIBUTE_CHIP_CLASS, className);
  if (!onClick) {
    return (
      <span className={chipClassName}>
        <span className="truncate">{label}</span>
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={accessibleName}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        chipClassName,
        "cursor-pointer transition-colors active:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
      <IconSelector aria-hidden="true" className="opacity-70" />
    </button>
  );
}
