import { Button } from "@/components/ui/button";
import { useImpersonation } from "@/hooks/use-impersonation";
import { IconUserScan } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ImpersonationBanner() {
  const { t } = useTranslation("common");
  const [isExiting, setIsExiting] = useState(false);
  const { isImpersonating, isViewOnly, impersonatedUser, stop } = useImpersonation();

  if (!isImpersonating || !impersonatedUser) return null;

  async function handleExit() {
    setIsExiting(true);
    await stop();
  }

  return (
    <div className="flex items-center justify-center gap-2 border-b border-info-border bg-info-muted px-4 py-1.5 text-xs text-info-foreground">
      <IconUserScan className="size-3.5 shrink-0" />
      <span>
        {t(isViewOnly ? "impersonation.bannerViewOnly" : "impersonation.bannerCanEdit", {
          name: impersonatedUser.name || impersonatedUser.email,
        })}
      </span>
      <Button
        variant="outline"
        className="shrink-0 border-info-border bg-transparent text-info-foreground hover:bg-info-border/40"
        disabled={isExiting}
        onClick={() => void handleExit()}
      >
        {t("impersonation.exitButton")}
      </Button>
    </div>
  );
}
