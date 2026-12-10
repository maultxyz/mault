import { Button } from "@/components/ui/button";
import { copyWithToast } from "@/lib/clipboard";
import type { OrgProfileDomainUrlRowProps } from "@/lib/interfaces/org-profile";
import { IconCopy, IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OrgProfileDomainUrlRow({ url, showsActions }: OrgProfileDomainUrlRowProps) {
  const { t } = useTranslation("org-profile");
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-foreground/6 p-3 md:flex-row md:items-center md:p-2">
      <p className="min-w-0 flex-1 break-all text-sm font-medium">
        <span className="sr-only">{t("link.urlLabel")} </span>
        {url}
      </p>
      {showsActions && (
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => void copyWithToast(url, t("link.copied"), t("link.copyFailed"))}
          >
            <IconCopy />
            {t("link.copy")}
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<a href={url} target="_blank" rel="noopener noreferrer" />}
          >
            <IconExternalLink />
            {t("link.open")}
          </Button>
        </div>
      )}
    </div>
  );
}
