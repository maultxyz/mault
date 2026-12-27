import { ConfirmDialog } from "@/components/confirm-dialog";
import { SelectionActionBar } from "@/components/selection-action-bar";
import { Button } from "@/components/ui/button";
import { useBusinessAction } from "@/features/business/api/use-business";
import { runCardReservationBulkAction } from "@/features/card-reservations/api/card-reservations";
import {
  SELECTION_ACTION_BAR_BUTTON_CLASS,
  SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS,
} from "@/lib/constants/card-grid";
import type { CardReservationSelectionBarProps } from "@/lib/interfaces/card-reservations";
import { toast } from "@/lib/toast";
import {
  cardReservationBulkTargets,
  reopenableReservationsOf,
  type CardReservationBulkAction,
} from "@magic-vault/shared";
import { IconCheck, IconRotateClockwise, IconRoute, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CardReservationSelectionBar({
  checkedGroups,
  isBusy,
  onPickTogether,
  onClear,
  className,
}: CardReservationSelectionBarProps) {
  const { t } = useTranslation("business");
  const runBusinessAction = useBusinessAction();
  const [confirmAction, setConfirmAction] = useState<CardReservationBulkAction | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  if (checkedGroups.length === 0) return null;
  const targets = cardReservationBulkTargets(checkedGroups);
  const isDisabled = isBusy || isRunning;
  const reopenRemovesSales = targets.reopen.some((group) =>
    reopenableReservationsOf(group).some(({ status }) => status === "collected"),
  );

  const runBulkAction = async (action: CardReservationBulkAction) => {
    setIsRunning(true);
    const result = await runBusinessAction(() =>
      runCardReservationBulkAction({
        action,
        requestGuids: targets[action].map((group) => group.requestGuid),
      }),
    );
    setIsRunning(false);
    setConfirmAction(null);
    if (!result?.data) return;
    const { updatedCount, skippedCount } = result.data;
    if (updatedCount === 0) {
      toast.error(t("reservations.bulk.noneChanged"));
      return;
    }
    toast.success(
      [
        t(`reservations.bulk.done.${action}`, { count: updatedCount }),
        skippedCount > 0 ? t("reservations.bulk.skipped", { count: skippedCount }) : null,
      ]
        .filter(Boolean)
        .join(" "),
    );
    onClear();
  };

  return (
    <>
      <SelectionActionBar
        selectedCount={checkedGroups.length}
        selectionLabel={t("reservations.bulk.selected", { count: checkedGroups.length })}
        onClear={onClear}
        className={className}
      >
        <Button
          variant="ghost"
          className={SELECTION_ACTION_BAR_BUTTON_CLASS}
          disabled={targets.pull.length === 0 || isDisabled}
          onClick={() => onPickTogether(targets.pull)}
        >
          <IconRoute />
          {t("reservations.bulk.pickTogether", { count: targets.pull.length })}
        </Button>
        <Button
          variant="ghost"
          className={SELECTION_ACTION_BAR_BUTTON_CLASS}
          disabled={targets.collect.length === 0 || isDisabled}
          onClick={() => setConfirmAction("collect")}
        >
          <IconCheck />
          {t("reservations.bulk.collect", { count: targets.collect.length })}
        </Button>
        <Button
          variant="ghost"
          className={SELECTION_ACTION_BAR_BUTTON_CLASS}
          disabled={targets.reopen.length === 0 || isDisabled}
          onClick={() => setConfirmAction("reopen")}
        >
          <IconRotateClockwise />
          {t("reservations.bulk.reopen", { count: targets.reopen.length })}
        </Button>
        <Button
          className={SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS}
          disabled={targets.release.length === 0 || isDisabled}
          onClick={() => setConfirmAction("release")}
        >
          <IconX />
          {t("reservations.bulk.release", { count: targets.release.length })}
        </Button>
      </SelectionActionBar>
      {confirmAction && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setConfirmAction(null)}
          title={t(`reservations.bulk.${confirmAction}Title`, { count: targets[confirmAction].length })}
          description={[
            t(`reservations.bulk.${confirmAction}Description`, { count: targets[confirmAction].length }),
            confirmAction === "reopen" && reopenRemovesSales ? t("reservations.reopen.removesSales") : null,
          ]
            .filter(Boolean)
            .join(" ")}
          confirmLabel={t(`reservations.bulk.${confirmAction}Confirm`, {
            count: targets[confirmAction].length,
          })}
          cancelLabel={t("actions.back")}
          destructive={confirmAction === "release"}
          isPending={isRunning}
          onConfirm={() => void runBulkAction(confirmAction)}
        />
      )}
    </>
  );
}
