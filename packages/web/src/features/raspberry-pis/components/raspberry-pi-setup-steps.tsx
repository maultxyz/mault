import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { copyWithToast } from "@/lib/clipboard";
import { downloadBlob } from "@/lib/download";
import { formatShortDate } from "@/lib/format";
import type { RaspberryPiSetupStepsProps } from "@/lib/interfaces/raspberry-pis";
import {
  buildPiSetupConfigFile,
  formatPiSetupCode,
  PI_SETUP_CONFIG_FILE_NAME,
  PI_SETUP_HOTSPOT_SSID_PREFIX,
  piSetupImageUrl,
  RASPBERRY_PI_IMAGER_URL,
} from "@magic-vault/shared";
import {
  IconCircleCheck,
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconLoader2,
  IconWifi,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function RaspberryPiSetupSteps({ result, linkedHost }: RaspberryPiSetupStepsProps) {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const code = formatPiSetupCode(result.configFile.setupCode);

  function downloadSetupFile() {
    const file = buildPiSetupConfigFile(result.configFile);
    downloadBlob(new Blob([file], { type: "text/plain" }), PI_SETUP_CONFIG_FILE_NAME);
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex list-decimal flex-col gap-3 ps-5 text-sm">
        <li className="flex flex-col gap-1.5">
          <span>{t("raspberryPis.setup.stepImage")}</span>
          <div className="flex flex-wrap gap-1.5">
            <Button nativeButton={false} variant="outline" render={<a href={piSetupImageUrl(window.location.hostname)} />}>
              <IconDownload />
              {t("raspberryPis.setup.downloadImage")}
            </Button>
            <Button
              nativeButton={false}
              variant="ghost"
              render={<a href={RASPBERRY_PI_IMAGER_URL} target="_blank" rel="noopener noreferrer" />}
            >
              {t("raspberryPis.setup.getImager")}
              <IconExternalLink />
              <span className="sr-only">{tCommon("publicNav.opensInNewTab")}</span>
            </Button>
          </div>
        </li>
        <li className="flex flex-col gap-1.5">
          <span>{t("raspberryPis.setup.stepFile", { fileName: PI_SETUP_CONFIG_FILE_NAME })}</span>
          <div>
            <Button type="button" variant="outline" onClick={downloadSetupFile}>
              <IconDownload />
              {t("raspberryPis.setup.downloadFile")}
            </Button>
          </div>
        </li>
        <li>{t("raspberryPis.setup.stepBoot")}</li>
      </ol>

      <Callout variant="neutral" icon={IconWifi} title={t("raspberryPis.setup.hotspotTitle")}>
        <p>{t("raspberryPis.setup.hotspot", { network: `${PI_SETUP_HOTSPOT_SSID_PREFIX}…` })}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-foreground/70">{t("raspberryPis.setup.codeLabel")}</span>
          <code className="rounded-sm bg-foreground/6 px-2 py-1 font-mono text-sm tabular-nums">{code}</code>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("raspberryPis.setup.copyCode")}
            onClick={() =>
              void copyWithToast(code, t("raspberryPis.setup.codeCopied"), t("raspberryPis.setup.copyFailed"))
            }
          >
            <IconCopy />
          </Button>
        </div>
        <p className="mt-1 text-xs text-foreground/70">
          {t("raspberryPis.setup.codeExpires", { date: formatShortDate(result.expiresAt) })}
        </p>
      </Callout>

      <p role="status" className="flex items-center gap-2 text-sm">
        {linkedHost ? (
          <>
            <IconCircleCheck className="size-4 shrink-0 text-success-foreground" aria-hidden />
            {t("raspberryPis.setup.linked", { name: linkedHost.name })}
          </>
        ) : (
          <>
            <IconLoader2 className="size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
            {t("raspberryPis.setup.waiting")}
          </>
        )}
      </p>
    </div>
  );
}
