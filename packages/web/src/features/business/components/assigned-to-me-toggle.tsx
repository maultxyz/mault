import { Button } from "@/components/ui/button";
import type { AssignedToMeToggleProps } from "@/lib/interfaces/business";
import { IconUserCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function AssignedToMeToggle({ checked, onCheckedChange }: AssignedToMeToggleProps) {
  const { t } = useTranslation("business");
  return (
    <Button
      variant={checked ? "selected" : "outline"}
      size="icon"
      className="shrink-0"
      aria-pressed={checked}
      aria-label={t("orders.assignment.onlyMine")}
      title={t("orders.assignment.onlyMine")}
      onClick={() => onCheckedChange(!checked)}
    >
      <IconUserCheck />
    </Button>
  );
}
