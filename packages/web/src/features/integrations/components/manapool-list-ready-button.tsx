import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useManapoolActions } from "@/features/integrations/api/use-manapool";
import type { ManapoolListReadyButtonProps } from "@/lib/interfaces/listings";
import { IconCloudUpload, IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ManapoolListReadyButton({ readyCardCount }: ManapoolListReadyButtonProps) {
  const { t } = useTranslation("business");
  const isFlagOn = useFeatureFlag("quickListing");
  const { canUpload, upload } = useManapoolActions();
  const [isConfirming, setIsConfirming] = useState(false);
  if (!isFlagOn || !canUpload || readyCardCount === 0) return null;
  return (
    <>
      <Button disabled={upload.isPending} onClick={() => setIsConfirming(true)}>
        {upload.isPending ? (
          <IconLoader2 className="animate-spin motion-reduce:animate-none" />
        ) : (
          <IconCloudUpload />
        )}
        {t(upload.isPending ? "manapool.uploading" : "readyToList.manapool.action")}
      </Button>
      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={t("readyToList.manapool.title")}
        description={t("readyToList.manapool.description")}
        confirmLabel={t("readyToList.manapool.action")}
        cancelLabel={t("readyToList.manapool.cancel")}
        onConfirm={() => {
          setIsConfirming(false);
          upload.mutate(null);
        }}
      />
    </>
  );
}
