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
import { useCollections } from "@/features/collections/api/use-collections";
import { useStorageAccess } from "@/features/storage/api/use-storage-access";
import { EmptyAllBinsDialog } from "@/features/storage/components/empty-all-bins-dialog";
import type { SwitchPresetEmptyBinsDialogProps } from "@/lib/interfaces/bins";
import {
  storesEmptiedBinCards,
  type EmptyAllBinsOptions,
} from "@magic-vault/shared";
import { IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function SwitchPresetEmptyBinsDialog({
  pendingSwitch,
  onSwitch,
  onCancel,
}: SwitchPresetEmptyBinsDialogProps) {
  const { t, i18n } = useTranslation("bins");
  const { emptyAllBins, selectedSet } = useBinConfigs();
  const { activeCollection } = useCollections();
  const { isLocked: isStorageLocked } = useStorageAccess();
  const [choosesLocation, setChoosesLocation] = useState(false);
  const [isEmptying, setIsEmptying] = useState(false);
  const bins = pendingSwitch?.bins ?? [];
  const binNumbers = bins.map((bin) => bin.binNumber);
  const asksForLocation =
    storesEmptiedBinCards(selectedSet) && !isStorageLocked;

  const cancel = () => {
    setChoosesLocation(false);
    onCancel();
  };
  const emptyThenSwitch = async (options: EmptyAllBinsOptions) => {
    const emptied = await emptyAllBins(binNumbers, options);
    if (emptied) {
      setChoosesLocation(false);
      onSwitch();
    }
    return emptied;
  };
  const emptyBins = async () => {
    if (asksForLocation) {
      setChoosesLocation(true);
      return;
    }
    setIsEmptying(true);
    try {
      await emptyThenSwitch({});
    } finally {
      setIsEmptying(false);
    }
  };

  return (
    <>
      <Dialog
        open={!!pendingSwitch && !choosesLocation}
        onOpenChange={(open) => {
          if (!open) cancel();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("presetSwitchEmptyBins.title")}</DialogTitle>
            <DialogDescription>
              {t("presetSwitchEmptyBins.description", {
                count: bins.length,
                bins: new Intl.ListFormat(i18n.language, {
                  type: "conjunction",
                }).format(binNumbers.map(String)),
                next: pendingSwitch?.item.name ?? "",
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={cancel}>
              {t("cancel", { ns: "common" })}
            </Button>
            <Button variant="outline" disabled={isEmptying} onClick={onSwitch}>
              {t("presetSwitchEmptyBins.switchWithoutEmptying")}
            </Button>
            <Button disabled={isEmptying} onClick={() => void emptyBins()}>
              {isEmptying && <IconLoader2 className="animate-spin" />}
              {t("presetSwitchEmptyBins.emptyBins", { count: bins.length })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <EmptyAllBinsDialog
        open={!!pendingSwitch && choosesLocation}
        bins={bins}
        preferLocation={!!selectedSet?.isChaosMode}
        collectionGuid={activeCollection?.guid}
        canResetAutoAssignedRules={!!selectedSet?.autoAssignField}
        onOpenChange={(open) => {
          if (!open) cancel();
        }}
        onConfirm={emptyThenSwitch}
      />
    </>
  );
}
