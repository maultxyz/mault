import { ConfirmDialog } from "@/components/confirm-dialog";
import { markDeviceServiced } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import type { RollerCleaningServiceDialogProps } from "@/lib/interfaces/calibration";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function RollerCleaningServiceDialog({
  open,
  onOpenChange,
  deviceGuid,
  deviceName,
}: RollerCleaningServiceDialogProps) {
  const { t } = useTranslation("calibration");
  const run = useBusinessAction();
  const [isMarkingServiced, setIsMarkingServiced] = useState(false);

  const markServiced = async () => {
    setIsMarkingServiced(true);
    try {
      await run(
        () => markDeviceServiced(deviceGuid),
        t("rollerCleaning.servicePrompt.serviced"),
      );
      onOpenChange(false);
    } finally {
      setIsMarkingServiced(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("rollerCleaning.servicePrompt.title", { name: deviceName })}
      description={t("rollerCleaning.servicePrompt.description")}
      confirmLabel={t("rollerCleaning.servicePrompt.confirm")}
      cancelLabel={t("rollerCleaning.servicePrompt.cancel")}
      isPending={isMarkingServiced}
      onConfirm={() => void markServiced()}
    />
  );
}
