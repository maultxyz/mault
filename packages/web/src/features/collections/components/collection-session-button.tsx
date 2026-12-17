import { Button } from "@/components/ui/button";
import { useActiveCollectionSessionActions } from "@/features/collections/api/use-active-collection-session-actions";
import { IconLoader2, IconLockOpen } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CollectionSessionButton() {
  const { t } = useTranslation("collections");
  const { isLockedByMe, isReleasing, releaseScanSession } =
    useActiveCollectionSessionActions();

  if (!isLockedByMe) return null;

  return (
    <Button
      variant="ghost"
      size="icon"
      className="shrink-0 text-warning-foreground hover:bg-sidebar-accent hover:text-warning-foreground"
      aria-label={t("switcher.giveUpSession")}
      title={t("switcher.giveUpSession")}
      disabled={isReleasing}
      onClick={() => void releaseScanSession()}
    >
      {isReleasing ? <IconLoader2 className="animate-spin" /> : <IconLockOpen />}
    </Button>
  );
}
