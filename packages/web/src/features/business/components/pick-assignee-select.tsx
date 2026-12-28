import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePickAssignment } from "@/features/business/api/use-pick-assignment";
import { PICK_ASSIGNEE_UNASSIGNED_VALUE } from "@/lib/constants/business";
import type { PickAssigneeSelectProps } from "@/lib/interfaces/business";
import { IconUser } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PickAssigneeSelect({ order }: PickAssigneeSelectProps) {
  const { t } = useTranslation("business");
  const { userId, isManager, isTracked, assignees, assign } = usePickAssignment(order);
  if (!isTracked || !isManager || order.status !== "open") return null;

  const assigneeOptions =
    order.assignedToUserId && !assignees.some((assignee) => assignee.userId === order.assignedToUserId)
      ? [...assignees, { userId: order.assignedToUserId, name: order.assignedToName ?? "" }]
      : assignees;

  return (
    <Select
      value={order.assignedToUserId ?? PICK_ASSIGNEE_UNASSIGNED_VALUE}
      onValueChange={(next) =>
        void assign(!next || next === PICK_ASSIGNEE_UNASSIGNED_VALUE ? null : next)
      }
    >
      <SelectTrigger
        className="w-auto max-w-40"
        aria-label={t("orders.assignment.assignee")}
        title={t("orders.assignment.assignee")}
      >
        <IconUser aria-hidden />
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
}
