import { IconBadge } from "@/components/icon-badge";
import { HOME_HIGHLIGHT_ROW_TONE_CLASS } from "@/lib/constants/home";
import type { HomeHighlightRowProps } from "@/lib/interfaces/home";
import { cn } from "@/lib/utils";
import { IconChevronRight } from "@tabler/icons-react";
import { Link } from "react-router-dom";

export function HomeHighlightRow({ icon: RowIcon, tone, title, description, to }: HomeHighlightRowProps) {
  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-3 rounded-card border p-4 transition-colors hover:bg-foreground/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:p-2.5",
        HOME_HIGHLIGHT_ROW_TONE_CLASS[tone],
      )}
    >
      <IconBadge aria-hidden tone={tone}>
        <RowIcon className="size-4" />
      </IconBadge>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-foreground">{title}</span>
        <span className="line-clamp-2 text-xs text-foreground/70">{description}</span>
      </span>
      <IconChevronRight aria-hidden className="size-4 shrink-0 text-foreground/70" />
    </Link>
  );
}
