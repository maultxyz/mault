import { Button } from "@/components/ui/button";
import { UnmatchedCardsInGridSwitch } from "@/features/scanner/components/unmatched-cards-in-grid-switch";
import type { UnmatchedCardsFilterActionsProps } from "@/lib/interfaces/scanner";
import { IconLayoutGrid } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function UnmatchedCardsFilterActions({
  count,
  onViewAll,
}: UnmatchedCardsFilterActionsProps) {
  const { t } = useTranslation("scanner");
  return (
    <div className="flex flex-col gap-2">
      <Button variant="secondary" className="self-start" onClick={onViewAll}>
        <IconLayoutGrid />
        {t("unmatchedCardsPanel.viewAll", { count })}
      </Button>
      <UnmatchedCardsInGridSwitch labelClassName="text-sm" />
    </div>
  );
}
