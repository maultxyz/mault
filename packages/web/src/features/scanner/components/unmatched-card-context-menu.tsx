import { ConfirmDialog } from "@/components/confirm-dialog";
import { DeleteDialog } from "@/components/delete-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { invalidateUnmatchedCards } from "@/features/collections/lib/card-page-cache";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { UnmatchedCardContextMenuProps } from "@/lib/interfaces/scanner";
import { toast } from "@/lib/toast";
import {
  IconSearch,
  IconSquare,
  IconSquareCheck,
  IconTextScan2,
  IconTrash,
} from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function UnmatchedCardContextMenu({
  entry,
  collectionGuid,
  isSelected = false,
  onOpen,
  onToggleSelect,
  onRetry,
  onRemove,
  children,
}: UnmatchedCardContextMenuProps) {
  const { t } = useTranslation("scanner");
  const queryClient = useQueryClient();
  const isEnabled = useFeatureFlag("unmatchedCardActions");
  const [isRetryDialogOpen, setIsRetryDialogOpen] = useState(false);
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);

  if (!isEnabled) return children;

  const remove = async () => {
    if (!onRemove) return;
    const removed = await onRemove(entry.scanId);
    if (removed) {
      toast.success(t("unmatchedCardsPanel.selection.removed", { count: 1 }));
    } else {
      toast.error(t("unmatchedCardsPanel.removeFailed"));
    }
    await invalidateUnmatchedCards(queryClient, collectionGuid);
  };

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger render={<div />}>{children}</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuGroup>
            <ContextMenuLabel>
              {entry.diagnostics
                ? t(`unmatchedCardsPanel.reasons.${entry.diagnostics.reason}`)
                : t("unmatchedCardsPanel.imageAlt")}
            </ContextMenuLabel>
          </ContextMenuGroup>
          <ContextMenuItem onClick={onOpen}>
            <IconSearch />
            {t("unmatchedCardsPanel.contextMenu.identify")}
          </ContextMenuItem>
          {onToggleSelect && (
            <ContextMenuItem onClick={onToggleSelect}>
              {isSelected ? <IconSquareCheck /> : <IconSquare />}
              {isSelected
                ? t("unmatchedCardsPanel.contextMenu.deselect")
                : t("unmatchedCardsPanel.contextMenu.select")}
            </ContextMenuItem>
          )}
          {onRetry && (
            <ContextMenuItem onClick={() => setIsRetryDialogOpen(true)}>
              <IconTextScan2 />
              {t("unmatchedCardsPanel.retry.action")}
            </ContextMenuItem>
          )}
          {onRemove && (
            <>
              <ContextMenuSeparator />
              <ContextMenuItem
                variant="destructive"
                onClick={() => setIsRemoveDialogOpen(true)}
              >
                <IconTrash />
                {t("unmatchedCardsPanel.remove")}
              </ContextMenuItem>
            </>
          )}
        </ContextMenuContent>
      </ContextMenu>
      {onRetry && (
        <ConfirmDialog
          open={isRetryDialogOpen}
          onOpenChange={setIsRetryDialogOpen}
          title={t("unmatchedCardsPanel.retry.confirmTitle", { count: 1 })}
          description={t("unmatchedCardsPanel.retry.confirmDescription")}
          confirmLabel={t("unmatchedCardsPanel.retry.confirm")}
          cancelLabel={t("common:actions.cancel")}
          onConfirm={() => {
            setIsRetryDialogOpen(false);
            onRetry(entry.scanId);
          }}
        />
      )}
      {onRemove && (
        <DeleteDialog
          open={isRemoveDialogOpen}
          onOpenChange={setIsRemoveDialogOpen}
          title={t("unmatchedCardsPanel.selection.removeTitle", { count: 1 })}
          description={t("unmatchedCardsPanel.removeAllDescription")}
          confirmLabel={t("unmatchedCardsPanel.selection.remove")}
          onConfirm={() => void remove()}
        />
      )}
    </>
  );
}
