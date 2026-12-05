import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBulkPickAssignment } from "@/features/business/api/use-pick-assignment";
import { SELECTION_ACTION_BAR_BUTTON_CLASS } from "@/lib/constants/card-grid";
import type { OrderBulkAssignButtonProps } from "@/lib/interfaces/business";
import { IconChevronDown, IconUserCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OrderBulkAssignButton({ openOrders, onAssigned }: OrderBulkAssignButtonProps) {
  const { t } = useTranslation("business");
  const assignment = useBulkPickAssignment();
  const changeableOrders = openOrders.filter(assignment.canChange);
  const assign = async (assignedToUserId: string | null) => {
    if (await assignment.assignAll(changeableOrders, assignedToUserId)) onAssigned();
  };

  if (!assignment.isManager) {
    const claimableOrders = changeableOrders.filter((order) => !order.assignedToUserId);
    return (
      <Button
        variant="ghost"
        className={SELECTION_ACTION_BAR_BUTTON_CLASS}
        disabled={!assignment.userId || claimableOrders.length === 0 || assignment.isAssigning}
        onClick={() => void assign(assignment.userId)}
      >
        <IconUserCheck />
        {t("orders.bulk.assignToMe", { count: claimableOrders.length })}
      </Button>
    );
  }

  const otherAssignees = assignment.assignees.filter((assignee) => assignee.userId !== assignment.userId);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className={SELECTION_ACTION_BAR_BUTTON_CLASS}
            disabled={changeableOrders.length === 0 || assignment.isAssigning}
          />
        }
      >
        <IconUserCheck />
        {t("orders.bulk.assign", { count: changeableOrders.length })}
        <IconChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" side="top">
        <DropdownMenuItem onClick={() => void assign(assignment.userId)}>
          {t("orders.assignment.me")}
        </DropdownMenuItem>
        {otherAssignees.map((assignee) => (
          <DropdownMenuItem key={assignee.userId} onClick={() => void assign(assignee.userId)}>
            {assignee.name}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void assign(null)}>{t("orders.assignment.nobody")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
