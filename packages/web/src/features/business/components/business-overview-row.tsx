import { IconBadge } from "@/components/icon-badge";
import { BUSINESS_OVERVIEW_ROW_CLASS } from "@/lib/constants/business";
import type { BusinessOverviewRowProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { IconChevronRight } from "@tabler/icons-react";
import { Link } from "react-router-dom";

export function BusinessOverviewRow({
  to,
  title,
  meta,
  stacksMeta = false,
  icon: RowIcon,
}: BusinessOverviewRowProps) {
  return (
    <li>
      <Link to={to} className={BUSINESS_OVERVIEW_ROW_CLASS}>
        <IconBadge aria-hidden size="compact" tone="cards" className="md:size-6">
          <RowIcon className="size-4 md:size-3.5" />
        </IconBadge>
        <span
          className={cn("flex min-w-0 flex-1", stacksMeta ? "flex-col" : "items-center gap-3")}
        >
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{title}</span>
          {meta && <span className="shrink-0 text-xs text-foreground/70 tabular-nums">{meta}</span>}
        </span>
        <IconChevronRight aria-hidden className="size-3.5 shrink-0 text-foreground/70" />
      </Link>
    </li>
  );
}
