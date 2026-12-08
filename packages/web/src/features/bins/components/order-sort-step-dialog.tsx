import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useOrderSortPass } from "@/features/bins/api/use-order-sort-pass";
import type { OrderSortStepDialogProps } from "@/lib/interfaces/bins";
import { useTranslation } from "react-i18next";

export function OrderSortStepDialog({ pendingPath, onClose }: OrderSortStepDialogProps) {
  const { t } = useTranslation("bins");
  const { isPresetMutating } = useBinConfigs();
  const { passForPath, goToPath } = useOrderSortPass();
  const target = pendingPath === null ? null : passForPath(pendingPath);

  const confirmStep = async () => {
    if (pendingPath === null) return;
    if (await goToPath(pendingPath)) onClose();
  };

  return (
    <Dialog
      open={pendingPath !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t("orderSortPanel.confirmTitle", {
              first: target?.firstPosition ?? "",
              last: target?.lastPosition ?? "",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("orderSortPanel.confirmDescription", {
              count: target?.cardCount ?? 0,
            })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("orderSortPanel.cancel")}
          </Button>
          <Button type="button" disabled={isPresetMutating} onClick={confirmStep}>
            {t("orderSortPanel.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
