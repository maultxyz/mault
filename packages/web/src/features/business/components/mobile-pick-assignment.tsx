import { Button } from "@/components/ui/button";
import { usePickAssignment } from "@/features/business/api/use-pick-assignment";
import { PickAssigneeSelect } from "@/features/business/components/pick-assignee-select";
import type { MobilePickAssignmentProps } from "@/lib/interfaces/business";
import { IconUsers } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobilePickAssignment({ order, canAct }: MobilePickAssignmentProps) {
  const { t } = useTranslation("business");
  const { userId, isManager, isTracked, state, assign } = usePickAssignment(order);
  if (!isTracked || order.status !== "open") return null;
  if (!isManager && state !== "unassigned") return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-card border bg-card py-2 pr-2 pl-3">
      <IconUsers aria-hidden className="size-5 shrink-0 text-foreground/70" />
      <p className="min-w-fit flex-1 text-sm whitespace-nowrap">{t("orders.assignment.assignee")}</p>
      {isManager ? (
        <PickAssigneeSelect order={order} />
      ) : (
        <span className="text-sm text-foreground/70">{t("orders.assignment.nobody")}</span>
      )}
      {state === "unassigned" && canAct && (
        <Button onClick={() => void assign(userId)}>{t("orders.assignment.assignToMe")}</Button>
      )}
    </div>
  );
}
