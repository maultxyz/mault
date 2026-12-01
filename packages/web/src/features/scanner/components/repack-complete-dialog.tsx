import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import type { RepackCompleteDialogProps } from "@/lib/interfaces/scanner";
import { IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function RepackCompleteDialog({
  binNumbers,
  onEmptyAll,
  onClose,
}: RepackCompleteDialogProps) {
  const { t } = useTranslation("scanner");
  const [isEmptying, setIsEmptying] = useState(false);

  const emptyAll = async () => {
    setIsEmptying(true);
    try {
      await onEmptyAll();
    } finally {
      setIsEmptying(false);
    }
  };

  return (
    <DynamicDialog
      open={!!binNumbers?.length}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={t("repackCompleteDialog.title")}
      description={t("repackCompleteDialog.description", {
        count: binNumbers?.length ?? 0,
        bins: binNumbers?.join(", ") ?? "",
      })}
      className="sm:max-w-md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t("repackCompleteDialog.notNow")}
          </Button>
          <Button onClick={() => void emptyAll()} disabled={isEmptying}>
            {isEmptying && <IconLoader2 className="animate-spin" />}
            {t("repackCompleteDialog.emptyAll")}
          </Button>
        </>
      }
    />
  );
}
