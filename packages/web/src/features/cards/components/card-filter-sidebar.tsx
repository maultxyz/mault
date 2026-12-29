import { CardFilterPanel } from "@/features/cards/components/card-filter-panel";
import type { CardFilterSidebarProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function CardFilterSidebar({
  className,
  stickyTop,
  scrollAreaPaddingBottom = "0px",
  leadingFilters,
  ...panelProps
}: CardFilterSidebarProps) {
  const { t } = useTranslation("cards");
  return (
    <aside
      aria-label={t("publicBrowse.filtersHeading")}
      className={cn("sticky flex w-64 shrink-0 flex-col gap-3 overflow-y-auto overscroll-contain border-r p-3 pb-20 lg:w-72", className)}
      style={{ top: stickyTop, height: `calc(100cqh - (${stickyTop}) + ${scrollAreaPaddingBottom})` }}
    >
      <h2 className="font-heading text-sm font-semibold">{t("publicBrowse.filtersHeading")}</h2>
      {leadingFilters}
      <CardFilterPanel {...panelProps} />
    </aside>
  );
}
