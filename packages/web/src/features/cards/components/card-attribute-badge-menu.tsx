import { badgeVariants } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CardAttributeBadgeMenuProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { IconChevronDown } from "@tabler/icons-react";

export function CardAttributeBadgeMenu({
  label,
  value,
  options,
  onChange,
  icon,
  className,
}: CardAttributeBadgeMenuProps) {
  const selectedLabel = options.find((option) => option.value === value)?.label ?? value;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={`${label}: ${selectedLabel}`}
            className={cn(
              badgeVariants({ variant: "secondary" }),
              "h-6 cursor-pointer px-2 hover:bg-secondary/80",
              className,
            )}
          />
        }
      >
        {icon}
        <span className="truncate">{selectedLabel}</span>
        <IconChevronDown data-icon="inline-end" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={value} onValueChange={(next: string) => onChange(next)}>
            {options.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
