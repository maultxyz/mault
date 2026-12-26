import { ConfirmDialog } from "@/components/confirm-dialog";
import { reopenOrder } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import type { OrderReopenDialogProps } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function OrderReopenDialog({ order, open, onOpenChange }: OrderReopenDialogProps) {
  const { t } = useTranslation("business");
  const run = useBusinessAction();
  const [isPending, setIsPending] = useState(false);
  const returningCardCount = order.reopen?.returningCardCount ?? 0;

  const reopen = async () => {
    setIsPending(true);
    const result = await run(() => reopenOrder(order.guid));
    setIsPending(false);
    if (!result?.data) return;
    const { restoredCardCount, unfilledCardCount } = result.data;
    if (unfilledCardCount > 0) {
      toast.info(t("orders.reopen.doneWithMissing", { count: unfilledCardCount }));
    } else {
      toast.success(
        restoredCardCount > 0
          ? t("orders.reopen.doneWithCards", { count: restoredCardCount })
          : t("orders.reopen.done"),
      );
    }
    onOpenChange(false);
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("orders.reopen.title")}
      description={
        order.status === "cancelled"
          ? t("orders.reopen.cancelledDescription")
          : returningCardCount > 0
            ? t("orders.reopen.completedDescription", { count: returningCardCount })
            : t("orders.reopen.completedEmptyDescription")
      }
      confirmLabel={t("orders.reopen.button")}
      cancelLabel={t("actions.back")}
      isPending={isPending}
      onConfirm={() => void reopen()}
    >
      {returningCardCount > 0 && (
        <p className="text-xs text-foreground/70">{t("orders.reopen.lost")}</p>
      )}
    </ConfirmDialog>
  );
}
