import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { AssignedToMeToggleProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function AssignedToMeToggle({ checked, onCheckedChange }: AssignedToMeToggleProps) {
  const { t } = useTranslation("business");
  return (
    <div className="flex items-center justify-between gap-3 px-1">
      <Label htmlFor="picks-assigned-to-me" className="text-control font-normal">
        {t("orders.assignment.onlyMine")}
      </Label>
      <Switch id="picks-assigned-to-me" checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
