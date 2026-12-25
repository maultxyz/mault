import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shareLinkDisplayUrl, shareLinkUrl } from "@/features/share-links/lib/share-link-paths";
import { useQrCodeDataUrl } from "@/hooks/use-qr-code-data-url";
import { copyWithToast } from "@/lib/clipboard";
import { formatDateTime } from "@/lib/format";
import type { ShareLinkDetailsProps } from "@/lib/interfaces/share-links";
import { IconCheck, IconCopy, IconDeviceTv, IconExternalLink, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ShareLinkDetails({ link }: ShareLinkDetailsProps) {
  const { t } = useTranslation("common");
  const { t: tShareLinks } = useTranslation("share-links");
  const url = shareLinkUrl(link);
  const displayUrl = shareLinkDisplayUrl(link);
  const qrCodeDataUrl = useQrCodeDataUrl(url);
  const copy = (value: string) =>
    void copyWithToast(value, t("shareLink.copied"), t("shareLink.copyFailed"));

  const options = [
    { isOn: link.showsPrices, label: tShareLinks(link.showsPrices ? "pricesShown" : "pricesHidden") },
    ...(link.kind === "collection"
      ? [
          {
            isOn: link.showsStats !== false,
            label: tShareLinks(link.showsStats === false ? "statsHidden" : "statsShown"),
          },
        ]
      : []),
    { isOn: link.showsScans, label: tShareLinks(link.showsScans ? "scansShown" : "scansHidden") },
    ...(link.purpose === "trade" && link.requiresGuestContact !== false
      ? [{ isOn: true, label: tShareLinks("contactRequired") }]
      : []),
    ...(link.purpose === "trade" && link.requiresGuestAccount
      ? [{ isOn: true, label: tShareLinks("accountRequired") }]
      : []),
    ...(link.isPublic ? [{ isOn: true, label: tShareLinks("publicLink") }] : []),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-4 rounded-lg bg-foreground/6 p-3 md:flex-row">
        <div className="size-44 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-border md:size-32">
          {qrCodeDataUrl && (
            <img
              src={qrCodeDataUrl}
              alt={t("shareLink.qrAlt")}
              className="size-full animate-in fade-in motion-reduce:animate-none"
            />
          )}
        </div>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
          <Input
            readOnly
            aria-label={t("shareLink.linkLabel")}
            value={url}
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className="flex gap-1.5">
            <Button type="button" className="flex-1" onClick={() => copy(url)}>
              <IconCopy />
              {t("shareLink.copy")}
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              role="link"
              render={
                <a href={url} target="_blank" rel="noopener noreferrer">
                  <IconExternalLink />
                  {t("shareLink.open")}
                </a>
              }
            />
          </div>
          <p className="text-xs text-foreground/70 tabular-nums">
            {[
              t("shareLink.expiresAt", { date: formatDateTime(link.expiresAt) }),
              link.clickCount !== undefined && tShareLinks("clicks", { count: link.clickCount }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
      <ul aria-label={t("shareLink.optionsLabel")} className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {options.map(({ isOn, label }) => {
          const Icon = isOn ? IconCheck : IconX;
          return (
            <li key={label} className="flex items-center gap-2 text-control">
              <Icon className="size-4 shrink-0 text-foreground/70" aria-hidden />
              {label}
            </li>
          );
        })}
      </ul>
      {displayUrl && (
        <div className="flex items-center gap-3 border-t border-border pt-4">
          <IconDeviceTv className="size-5 shrink-0 text-foreground/70" aria-hidden />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-control font-medium">{t("shareLink.displayTitle")}</p>
            <p className="text-xs text-foreground/70">{t("shareLink.displayDescription")}</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t("shareLink.copyDisplay")}
              title={t("shareLink.copyDisplay")}
              onClick={() => copy(displayUrl)}
            >
              <IconCopy />
            </Button>
            <Button
              variant="outline"
              size="icon"
              nativeButton={false}
              role="link"
              aria-label={t("shareLink.openDisplay")}
              title={t("shareLink.openDisplay")}
              render={
                <a href={displayUrl} target="_blank" rel="noopener noreferrer">
                  <IconExternalLink />
                </a>
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
