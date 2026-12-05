import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { usePickAssignment } from "@/features/business/api/use-pick-assignment";
import { PICK_ASSIGNEE_UNASSIGNED_VALUE } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { PickAssignmentSectionProps } from "@/lib/interfaces/business";

export function PickAssignmentSection({ order, canFulfilOrders }: PickAssignmentSectionProps) {
  const { t } = useTranslation();
  const { userId, isManager, isTracked, state, assignees, assign } = usePickAssignment(order);
  const [pickerOpen, setPickerOpen] = useState(false);
  if (!isTracked || !state || order.status !== "open") return null;

  const assigneeName =
    order.assignedToUserId === userId ? t("business.picks.assignment.me") : (order.assignedToName ?? "");
  const options = [
    { value: PICK_ASSIGNEE_UNASSIGNED_VALUE, label: t("business.picks.assignment.nobody") },
    ...assignees.map((assignee) => ({
      value: assignee.userId,
      label: assignee.userId === userId ? t("business.picks.assignment.me") : assignee.name,
    })),
  ];

  return (
    <View style={{ gap: SPACING.sm }}>
      {state === "unassigned" ? (
        <Callout
          tone="info"
          title={t("business.picks.assignment.unassignedTitle")}
          description={t("business.picks.assignment.unassignedDescription")}
        />
      ) : state === "someoneElse" ? (
        <Callout
          tone="info"
          title={t("business.picks.assignment.someoneElseTitle", { name: order.assignedToName ?? "" })}
          description={
            isManager
              ? t("business.picks.assignment.someoneElseManagerDescription")
              : t("business.picks.assignment.someoneElseDescription")
          }
        />
      ) : null}
      {isManager || state === "mine" ? (
        <ListGroup>
          <ListRow
            icon="users"
            title={t("business.picks.assignment.assignee")}
            value={order.assignedToUserId ? assigneeName : t("business.picks.assignment.nobody")}
            onPress={isManager && canFulfilOrders ? () => setPickerOpen(true) : undefined}
            accessibilityHint={isManager ? t("business.picks.assignment.changeHint") : undefined}
            right={
              !isManager && state === "mine" && canFulfilOrders ? (
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("business.picks.assignment.unassign")}
                  onPress={() => void assign(null)}
                />
              ) : undefined
            }
            rightIsInteractive={!isManager && state === "mine" && canFulfilOrders}
          />
        </ListGroup>
      ) : null}
      {state === "unassigned" && canFulfilOrders ? (
        <Button
          size="lg"
          icon="check"
          label={t("business.picks.assignment.assignToMe")}
          onPress={() => void assign(userId)}
        />
      ) : null}
      <OptionSheet
        visible={pickerOpen}
        title={t("business.picks.assignment.assignee")}
        options={options}
        selected={[order.assignedToUserId ?? PICK_ASSIGNEE_UNASSIGNED_VALUE]}
        onSelect={(value) => {
          setPickerOpen(false);
          void assign(value === PICK_ASSIGNEE_UNASSIGNED_VALUE ? null : value);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}
