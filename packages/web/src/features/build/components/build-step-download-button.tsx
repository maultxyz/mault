import { Button } from "@/components/ui/button";
import type { BuildStepDownloadButtonProps } from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import { IconDownload, IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BuildStepDownloadButton({
  download,
  className,
}: BuildStepDownloadButtonProps) {
  const { t } = useTranslation("common");

  return (
    <Button
      variant="outline"
      className={cn("self-start", className)}
      nativeButton={false}
      render={
        <a href={download.href} target="_blank" rel="noopener noreferrer" />
      }
    >
      <IconDownload />
      {download.label}
      <IconExternalLink className="text-foreground/70" />
      <span className="sr-only">{t("publicNav.opensInNewTab")}</span>
    </Button>
  );
}
