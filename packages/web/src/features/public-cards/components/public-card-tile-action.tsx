import { Button } from "@/components/ui/button";
import type { PublicCardTileActionProps } from "@/lib/interfaces/public-cards";
import { IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicCardTileAction({
  isAdded,
  label,
  accessibleLabel,
  onToggle,
}: PublicCardTileActionProps) {
  const { t } = useTranslation("cards");
  return (
    <Button
      type="button"
      variant={isAdded ? "outline-selected" : "outline"}
      className="ml-auto max-md:grow"
      aria-pressed={isAdded}
      aria-label={accessibleLabel}
      onClick={onToggle}
    >
      {isAdded && <IconCheck />}
      {isAdded ? t("publicBrowse.tileAdded") : label}
    </Button>
  );
}
