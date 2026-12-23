import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cancelOrder } from "@/features/business/api/business";
import { useBusinessAccess, useBusinessAction } from "@/features/business/api/use-business";
import { useAuthSession } from "@/lib/auth";
import type { OrderListContextMenuProps } from "@/lib/interfaces/business";
import { pickAssignmentState } from "@magic-vault/shared";
import { IconX } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function OrderListContextMenu({ order, children }: OrderListContextMenuProps) {
  const { t } = useTranslation("business");
  const { access } = useBusinessAccess();
  const { data: session } = useAuthSession();
  const run = useBusinessAction();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const canCancel =
    order.status === "open" &&
    (access?.canFulfilOrders ?? false) &&
    ((access?.canManageSettings ?? false) ||
      pickAssignmentState(order, session?.user?.id ?? null) !== "someoneElse");

  if (!canCancel) return children;

  const cancel = async () => {
    setIsCancelling(true);
    const result = await run(() => cancelOrder(order.guid), t("orders.cancelled"));
    setIsCancelling(false);
    if (result) setIsConfirmOpen(false);
  };

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger render={<div className="flex min-w-0 flex-1" />}>{children}</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem variant="destructive" onClick={() => setIsConfirmOpen(true)}>
            <IconX />
            {t("orders.cancel")}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title={t("orders.cancelTitle")}
        description={t("orders.cancelDescription")}
        confirmLabel={t("orders.cancel")}
        cancelLabel={t("actions.back")}
        destructive
        isPending={isCancelling}
        onConfirm={() => void cancel()}
      />
    </>
  );
}
