import { Button } from "@/components/ui/button";
import { shareLinkUrl } from "@/features/share-links/lib/share-link-paths";
import { shareLinkTitle, shareLinkTypeTitle } from "@/features/share-links/lib/share-link-title";
import { copyWithToast } from "@/lib/clipboard";
import { formatShortDate, formatShortDateTime } from "@/lib/format";
import type { ShareLinkRowProps } from "@/lib/interfaces/share-links";
import { IconArrowsExchange, IconCopy, IconEye, IconPencil } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ShareLinkRow({ link, onOpen, onEdit, showsSubject = false }: ShareLinkRowProps) {
  const { t } = useTranslation("share-links");
  const created = formatShortDateTime(link.createdAt);
  const TypeIcon = link.purpose === "trade" ? IconArrowsExchange : IconEye;
  const copyLabel = t("copyLabel", { date: created });
  const editLabel = t("editLabel", { date: created });

  return (
    <li className="flex items-center gap-1 p-1 max-md:-mx-3">
      <button
        type="button"
        onClick={() => onOpen(link)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
      >
        <TypeIcon className="size-4 shrink-0 text-foreground/70" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm font-medium">
            {showsSubject
              ? [link.label, link.subjectName].filter(Boolean).join(" · ")
              : shareLinkTitle(t, link)}
          </span>
          <span className="text-xs text-foreground/70 tabular-nums">
            {[
              link.label && !showsSubject && shareLinkTypeTitle(t, link.purpose),
              t("expires", { date: formatShortDate(link.expiresAt) }),
              link.clickCount !== undefined && t("clicks", { count: link.clickCount }),
              !link.showsPrices && t("pricesHidden"),
              link.isPublic && t("publicLink"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={copyLabel}
        title={copyLabel}
        onClick={() => void copyWithToast(shareLinkUrl(link), t("copied"), t("copyFailed"))}
      >
        <IconCopy />
      </Button>
      {onEdit && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={editLabel}
          title={editLabel}
          onClick={() => onEdit(link)}
        >
          <IconPencil />
        </Button>
      )}
    </li>
  );
}
