import { Button } from "@/components/ui/button";
import { useManapoolActions } from "@/features/integrations/api/use-manapool";
import type { ManapoolUploadActionProps } from "@/lib/interfaces/business";
import { IconCloudUpload, IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ManapoolUploadAction({ scanIds, buttonClassName }: ManapoolUploadActionProps) {
  const { t } = useTranslation("business");
  const { canUpload, upload } = useManapoolActions();
  if (!canUpload) return null;
  return (
    <Button
      variant="ghost"
      className={buttonClassName}
      disabled={upload.isPending || scanIds.length === 0}
      onClick={() => upload.mutate(scanIds)}
    >
      {upload.isPending ? (
        <IconLoader2 className="animate-spin motion-reduce:animate-none" />
      ) : (
        <IconCloudUpload />
      )}
      {upload.isPending ? t("manapool.uploading") : t("manapool.upload")}
    </Button>
  );
}

