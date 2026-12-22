import { CardFilterPanel } from "@/features/cards/components/card-filter-panel";
import type { CardFilterSidebarProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function CardFilterSidebar({ className, ...panelProps }: CardFilterSidebarProps) {
  const { t } = useTranslation("cards");
  return (
    <aside
      aria-label={t("publicBrowse.filtersHeading")}
      className={cn("flex w-64 shrink-0 flex-col gap-3 border-r p-3 lg:w-72", className)}
    >
      <h2 className="font-heading text-sm font-semibold">{t("publicBrowse.filtersHeading")}</h2>
      <CardFilterPanel {...panelProps} />
    </aside>
  );
}
