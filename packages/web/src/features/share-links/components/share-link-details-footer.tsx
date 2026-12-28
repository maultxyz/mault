import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import type { ShareLinkDetailsFooterProps } from "@/lib/interfaces/share-links";
import { IconLoader2, IconPencil, IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ShareLinkDetailsFooter({ isRevoking, onRevoke, onEdit }: ShareLinkDetailsFooterProps) {
  const { t } = useTranslation("share-links");
  const [confirmsRevoke, setConfirmsRevoke] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        className="text-destructive hover:text-destructive md:mr-auto"
        disabled={isRevoking}
        onClick={() => setConfirmsRevoke(true)}
      >
        {isRevoking ? (
          <IconLoader2 className="animate-spin motion-reduce:animate-none" />
        ) : (
          <IconTrash />
        )}
        {t("revokeLink")}
      </Button>
      {onEdit && (
        <Button variant="outline" onClick={onEdit}>
          <IconPencil />
          {t("edit")}
        </Button>
      )}
      <ConfirmDialog
        open={confirmsRevoke}
        onOpenChange={setConfirmsRevoke}
        title={t("revokeTitle")}
        description={t("revokeDescription")}
        confirmLabel={t("revoke")}
        cancelLabel={t("keep")}
        destructive
        onConfirm={() => {
          setConfirmsRevoke(false);
          onRevoke();
        }}
      />
    </>
  );
}
