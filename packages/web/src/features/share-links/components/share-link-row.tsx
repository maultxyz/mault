import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { formatShortDate, formatShortDateTime } from "@/lib/format";
import type { ShareLinkRowProps } from "@/lib/interfaces/share-links";
import { cn } from "@/lib/utils";
import { IconCopy, IconLoader2, IconQrcode } from "@tabler/icons-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { copyWithToast } from "@/lib/clipboard";
import { shareLinkUrl } from "@/features/share-links/lib/share-link-paths";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ShareLinkRow({
  link,
  isRevoking,
  onShowQr,
  onRevoke,
  showsSubject = false,
}: ShareLinkRowProps) {
  const { t } = useTranslation("share-links");
  const isMobile = useIsMobile();
  const created = formatShortDateTime(link.createdAt);
  const [confirmsRevoke, setConfirmsRevoke] = useState(false);

  return (
    <div
      className={cn(
        "flex items-center gap-3 py-2.5 text-sm",
        !isMobile && "px-3",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {(link.label || showsSubject) && (
          <p className="truncate text-sm font-medium">
            {showsSubject ? [link.label, link.subjectName].filter(Boolean).join(" · ") : link.label}
          </p>
        )}
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge variant="outline">
            {link.purpose === "trade"
              ? t("common:shareLink.tradeType")
              : t("common:shareLink.monitorType")}
          </Badge>
          {!link.showsPrices && (
            <Badge variant="outline">{t("pricesHidden")}</Badge>
          )}
          {link.showsStats === false && <Badge variant="outline">{t("statsHidden")}</Badge>}
          {!link.showsScans && <Badge variant="outline">{t("scansHidden")}</Badge>}
          {link.isPublic && <Badge variant="outline">{t("publicLink")}</Badge>}
        </div>
        <p className="text-xs text-foreground/70">
          {[
            t("created", { date: formatShortDate(link.createdAt) }),
            t("expires", { date: formatShortDateTime(link.expiresAt) }),
            link.clickCount !== undefined && t("clicks", { count: link.clickCount }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("copyLabel", { date: created })}
          title={t("copyLabel", { date: created })}
          onClick={() =>
            void copyWithToast(shareLinkUrl(link), t("copied"), t("copyFailed"))
          }
        >
          <IconCopy />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("showQr", { date: created })}
          onClick={() => onShowQr(link)}
        >
          <IconQrcode />
        </Button>
        <Button
          type="button"
          variant="destructive"
          aria-label={t("revokeLabel", { date: created })}
          disabled={isRevoking}
          onClick={() => setConfirmsRevoke(true)}
        >
          {isRevoking && <IconLoader2 className="animate-spin" />}
          {t("revoke")}
        </Button>
      </div>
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
          onRevoke(link);
        }}
      />
    </div>
  );
}
