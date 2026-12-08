import { IconBadge } from "@/components/icon-badge";
import { BUSINESS_OVERVIEW_ROW_CLASS } from "@/lib/constants/business";
import type { BusinessOverviewRowProps } from "@/lib/interfaces/business";
import { IconChevronRight } from "@tabler/icons-react";
import { Link } from "react-router-dom";

export function BusinessOverviewRow({
  to,
  title,
  description,
  icon: RowIcon,
  tone,
}: BusinessOverviewRowProps) {
  return (
    <li>
      <Link to={to} className={BUSINESS_OVERVIEW_ROW_CLASS}>
        <IconBadge aria-hidden size="compact" tone={tone}>
          <RowIcon className="size-4" />
        </IconBadge>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{title}</span>
          <span className="text-xs text-foreground/70">{description}</span>
        </span>
        <IconChevronRight aria-hidden className="size-3.5 shrink-0 text-foreground/70" />
      </Link>
    </li>
  );
}
