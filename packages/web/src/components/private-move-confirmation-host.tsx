import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  answerPrivateMoveConfirmation,
  usePendingPrivateMoveConfirmation,
} from "@/lib/private-move-confirmation";
import { useTranslation } from "react-i18next";

export function PrivateMoveConfirmationHost() {
  const { t } = useTranslation("common");
  const pendingConfirmation = usePendingPrivateMoveConfirmation();
  return (
    <ConfirmDialog
      open={pendingConfirmation !== null}
      onOpenChange={(open) => {
        if (!open) answerPrivateMoveConfirmation(false);
      }}
      title={t("privateInventory.moveConfirmation.title")}
      description={
        pendingConfirmation
          ? t(
              pendingConfirmation.targetKind === "collection"
                ? "privateInventory.moveConfirmation.toCollection"
                : "privateInventory.moveConfirmation.toLocation",
              {
                name: pendingConfirmation.targetName,
              },
            )
          : ""
      }
      confirmLabel={t("privateInventory.moveConfirmation.confirm")}
      cancelLabel={t("privateInventory.moveConfirmation.cancel")}
      onConfirm={() => answerPrivateMoveConfirmation(true)}
    />
  );
}
