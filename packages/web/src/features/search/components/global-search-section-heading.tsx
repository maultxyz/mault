import type { GlobalSearchSectionHeadingProps } from "@/lib/interfaces/search";
import { cn } from "@/lib/utils";
import { IconChevronDown } from "@tabler/icons-react";

export function GlobalSearchSectionHeading({ id, label, isCollapsed, onToggle }: GlobalSearchSectionHeadingProps) {
  return (
    <button
      id={id}
      type="button"
      aria-expanded={!isCollapsed}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") event.stopPropagation();
      }}
      className="flex w-full items-center gap-1 rounded-sm px-2.5 py-1.5 text-left text-xs font-medium text-foreground/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
    >
      <IconChevronDown
        aria-hidden
        className={cn("size-3.5 transition-transform motion-reduce:transition-none", isCollapsed && "-rotate-90")}
      />
      {label}
    </button>
  );
}
