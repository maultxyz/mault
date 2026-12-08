import type { ValueChangeTextProps } from "@/lib/interfaces/library";
import { cn } from "@/lib/utils";
import { IconArrowDownRight, IconArrowUpRight } from "@tabler/icons-react";

export function ValueChangeText({ change, caption, className }: ValueChangeTextProps) {
  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center gap-0.5 text-xs font-medium tabular-nums",
        change.direction === "up"
          ? "text-success-foreground"
          : change.direction === "down"
            ? "text-destructive"
            : "text-foreground/70",
        className,
      )}
    >
      {change.direction === "up" && <IconArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />}
      {change.direction === "down" && <IconArrowDownRight aria-hidden="true" className="size-3.5 shrink-0" />}
      <span className="truncate">
        {caption ? `${change.change} (${change.percent}) ${caption}` : change.change}
      </span>
    </span>
  );
}
