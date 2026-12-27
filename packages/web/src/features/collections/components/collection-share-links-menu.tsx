import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useCollectionShareLinks } from "@/features/share-links/api/use-collection-share-links";
import { shareLinkUrl } from "@/features/share-links/lib/share-link-paths";
import { shareLinkSummary, shareLinkTitle } from "@/features/share-links/lib/share-link-title";
import { copyWithToast } from "@/lib/clipboard";
import { formatShortDateTime } from "@/lib/format";
import type { CollectionShareLinksMenuProps } from "@/lib/interfaces/collections";
import {
  IconArrowsExchange,
  IconChevronDown,
  IconCopy,
  IconEye,
  IconLink,
  IconSettings,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CollectionShareLinksMenu({
  collectionGuid,
  collectionName,
  onManage,
}: CollectionShareLinksMenuProps) {
  const { t } = useTranslation("share-links");
  const links = useCollectionShareLinks(collectionGuid);
  const [isOpen, setIsOpen] = useState(false);
  if (links.length === 0) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 tabular-nums"
            aria-label={t("collectionMenuLabel", { count: links.length, name: collectionName })}
          >
            <IconLink />
            {links.length}
            <IconChevronDown />
          </Button>
        }
      />
      <PopoverContent align="end" className="gap-1 p-1">
        <PopoverTitle className="px-2 pt-1.5">{t("collectionMenuTitle")}</PopoverTitle>
        <ul className="flex max-h-72 flex-col overflow-y-auto">
          {links.map((link) => {
            const TypeIcon = link.purpose === "trade" ? IconArrowsExchange : IconEye;
            const copyLabel = t("copyLabel", { date: formatShortDateTime(link.createdAt) });
            return (
              <li key={link.guid} className="flex items-center gap-1">
                <a
                  href={shareLinkUrl(link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <TypeIcon className="size-4 shrink-0 text-foreground/70" aria-hidden />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-control font-medium">{shareLinkTitle(t, link)}</span>
                    <span className="text-xs text-foreground/70 tabular-nums">
                      {shareLinkSummary(t, link, !!link.label)}
                    </span>
                  </span>
                </a>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={copyLabel}
                  title={copyLabel}
                  onClick={() => void copyWithToast(shareLinkUrl(link), t("copied"), t("copyFailed"))}
                >
                  <IconCopy />
                </Button>
              </li>
            );
          })}
        </ul>
        <div className="border-t pt-1">
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={() => {
              setIsOpen(false);
              onManage();
            }}
          >
            <IconSettings />
            {t("manageLinks")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
