import { Button } from "@/components/ui/button";
import type { CardFilterSidebarToggleButtonProps } from "@/lib/interfaces/cards";
import { IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CardFilterSidebarToggle({
  isOpen,
  onOpenChange,
  activeFilterCount,
}: CardFilterSidebarToggleButtonProps) {
  const { t } = useTranslation("cards");
  return (
    <Button
      type="button"
      variant={activeFilterCount > 0 ? "outline-selected" : "outline"}
      className="shrink-0"
      aria-pressed={isOpen}
      onClick={() => onOpenChange(!isOpen)}
    >
      {isOpen ? <IconLayoutSidebarLeftCollapse /> : <IconLayoutSidebarLeftExpand />}
      {t("publicBrowse.filtersHeading")}
      {activeFilterCount > 0 && (
        <span className="tabular-nums text-foreground/70">{activeFilterCount}</span>
      )}
    </Button>
  );
}
