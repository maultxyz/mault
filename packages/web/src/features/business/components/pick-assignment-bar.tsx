import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePickAssignment } from "@/features/business/api/use-pick-assignment";
import { PICK_ASSIGNEE_UNASSIGNED_VALUE } from "@/lib/constants/business";
import type { PickAssignmentBarProps } from "@/lib/interfaces/business";
import { IconUser, IconUserCheck, IconUserQuestion } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PickAssignmentBar({ order }: PickAssignmentBarProps) {
  const { t } = useTranslation("business");
  const { userId, isManager, isTracked, state, assignees, assign } = usePickAssignment(order);
  if (!isTracked || !state || order.status !== "open") return null;

  const assigneeOptions =
    order.assignedToUserId && !assignees.some((assignee) => assignee.userId === order.assignedToUserId)
      ? [...assignees, { userId: order.assignedToUserId, name: order.assignedToName ?? "" }]
      : assignees;
  const assigneePicker = isManager && (
    <Select
      value={order.assignedToUserId ?? PICK_ASSIGNEE_UNASSIGNED_VALUE}
      onValueChange={(next) =>
        void assign(!next || next === PICK_ASSIGNEE_UNASSIGNED_VALUE ? null : next)
      }
    >
      <SelectTrigger className="w-44" aria-label={t("orders.assignment.assignee")}>
        <SelectValue>
          {order.assignedToUserId
            ? order.assignedToUserId === userId
              ? t("orders.assignment.me")
              : order.assignedToName
            : t("orders.assignment.nobody")}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={PICK_ASSIGNEE_UNASSIGNED_VALUE}>{t("orders.assignment.nobody")}</SelectItem>
        {assigneeOptions.map((assignee) => (
          <SelectItem key={assignee.userId} value={assignee.userId}>
            {assignee.userId === userId ? t("orders.assignment.me") : assignee.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  if (state === "unassigned") {
    return (
      <Callout
        variant="info"
        icon={IconUserQuestion}
        title={t("orders.assignment.unassignedTitle")}
        action={
          <div className="flex flex-wrap gap-1.5">
            {assigneePicker}
            <Button onClick={() => void assign(userId)}>
              {t("orders.assignment.assignToMe")}
            </Button>
          </div>
        }
      >
        {t("orders.assignment.unassignedDescription")}
      </Callout>
    );
  }

  if (state === "mine") {
    return (
      <Callout
        variant="success"
        icon={IconUserCheck}
        title={t("orders.assignment.mineTitle")}
        action={
          <div className="flex flex-wrap gap-1.5">
            {assigneePicker}
            {!isManager && (
              <Button variant="outline" onClick={() => void assign(null)}>
                {t("orders.assignment.unassign")}
              </Button>
            )}
          </div>
        }
      />
    );
  }

  return (
    <Callout
      variant="neutral"
      icon={IconUser}
      title={t("orders.assignment.someoneElseTitle", { name: order.assignedToName ?? "" })}
      action={assigneePicker || undefined}
    >
      {isManager
        ? t("orders.assignment.someoneElseManagerDescription")
        : t("orders.assignment.someoneElseDescription")}
    </Callout>
  );
}
