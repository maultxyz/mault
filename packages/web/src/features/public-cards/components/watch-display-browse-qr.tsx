import { useQrCodeDataUrl } from "@/hooks/use-qr-code-data-url";
import { WATCH_DISPLAY_QR_CLASS } from "@/lib/constants/public-cards";
import type { WatchDisplayBrowseLinkProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function WatchDisplayBrowseQr({ browseUrl }: WatchDisplayBrowseLinkProps) {
  const { t } = useTranslation("scanner");
  const qrCodeDataUrl = useQrCodeDataUrl(browseUrl);
  if (!qrCodeDataUrl) return null;

  return (
    <div className={cn(WATCH_DISPLAY_QR_CLASS, "flex-col gap-1.5 display-fit:flex")}>
      <img
        src={qrCodeDataUrl}
        alt={t("watchDisplay.browseQrAlt")}
        className="aspect-square w-full rounded-lg bg-white ring-1 ring-border [image-rendering:pixelated]"
      />
      <p className="text-center text-xs font-semibold text-balance">
        {t("watchDisplay.scanToBrowse")}
      </p>
    </div>
  );
}
