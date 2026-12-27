import { ConfirmDialog } from "@/components/confirm-dialog";
import { reopenIntakeLot } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import type { IntakeReopenDialogProps } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function IntakeReopenDialog({ lot, open, onOpenChange }: IntakeReopenDialogProps) {
  const { t } = useTranslation("business");
  const run = useBusinessAction();
  const queryClient = useQueryClient();
  const [isPending, setIsPending] = useState(false);
  const returningCardCount = lot.reopen?.returningCardCount ?? 0;

  const reopen = async () => {
    setIsPending(true);
    const result = await run(() => reopenIntakeLot(lot.guid));
    setIsPending(false);
    if (!result?.data) return;
    void queryClient.invalidateQueries({ queryKey: collectionsQueryOptions.queryKey });
    toast.success(
      result.data.restoredCardCount > 0
        ? t("intake.reopen.doneWithCards", { count: result.data.restoredCardCount })
        : t("intake.reopen.done"),
    );
    onOpenChange(false);
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("intake.reopen.title")}
      description={
        returningCardCount > 0
          ? t("intake.reopen.description", { count: returningCardCount })
          : t("intake.reopen.emptyDescription")
      }
      confirmLabel={t("intake.reopen.button")}
      cancelLabel={t("actions.back")}
      isPending={isPending}
      onConfirm={() => void reopen()}
    />
  );
}
