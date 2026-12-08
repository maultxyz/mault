import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { OrderSortStepActionsProps } from "@/lib/interfaces/bins";
import {
  IconArrowRight,
  IconArrowUp,
  IconChevronDown,
  IconCornerDownRight,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OrderSortStepActions({
  pass,
  nextSiblingPath,
  disabled,
  onChoose,
}: OrderSortStepActionsProps) {
  const { t } = useTranslation("bins");
  const refeedableGroups = pass.groups
    .map((group, groupIndex) => ({ group, groupIndex }))
    .filter(({ group }) => group.lineCount > 1);

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {pass.path.length > 0 && (
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => onChoose(pass.path.slice(0, -1))}
        >
          <IconArrowUp /> {t("orderSortPanel.upLevel")}
        </Button>
      )}
      {refeedableGroups.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button type="button" variant="outline" disabled={disabled} />}
          >
            <IconCornerDownRight />
            {t("orderSortPanel.refeedBin")}
            <IconChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {refeedableGroups.map(({ group, groupIndex }) => (
              <DropdownMenuItem
                key={group.binNumber}
                onClick={() => onChoose([...pass.path, groupIndex])}
              >
                {t("orderSortPanel.refeedBinItem", {
                  bin: group.binNumber,
                  first: group.firstPosition,
                  last: group.lastPosition,
                })}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {nextSiblingPath && (
        <Button
          type="button"
          disabled={disabled}
          onClick={() => onChoose(nextSiblingPath)}
        >
          {t("orderSortPanel.nextPile")} <IconArrowRight />
        </Button>
      )}
    </div>
  );
}
