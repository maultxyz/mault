import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCardDetailActions } from "@/features/cards/api/use-card-detail-scope";
import { CardAttributeChip } from "@/features/cards/components/card-attribute-chip";
import { CardDetailActionsSheet } from "@/features/cards/components/card-detail-actions-sheet";
import { MarketplaceListedBadge } from "@/features/cards/components/marketplace-listed-badge";
import type { CardTagsMenuProps } from "@/lib/interfaces/cards";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import {
  cardTagsFor,
  cardTagNameKey,
  cardTagsSetOn,
  marketplaceByListedTag,
  type CardTag,
} from "@magic-vault/shared";
import { IconCheck, IconChevronDown, IconSparkles } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CardTagsMenu({
  scanId,
  isDownloaded,
  marketplaceListings,
  isReadyToList,
  isReviewed,
  isAutoReviewed,
  wasCorrected,
  showsAsChip,
}: CardTagsMenuProps) {
  const { t } = useTranslation("cards");
  const { setCardTags } = useCardDetailActions();
  const [sheetOpen, setSheetOpen] = useState(false);
  const tagFlags = {
    isDownloaded,
    reviewed: isReviewed,
    autoReviewed: isAutoReviewed,
    corrected: wasCorrected,
    marketplaceListings,
    isReadyToList,
  };
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const availableTags = cardTagsFor(canListOnMarketplaces);
  const tagsSet = cardTagsSetOn(tagFlags).filter((tag) => availableTags.includes(tag));
  const setTagName = (tag: CardTag) =>
    t(`cardTags.names.${cardTagNameKey(tag, tagFlags)}`);
  const toggle = (tag: CardTag) =>
    setCardTags(scanId, [tag], !tagsSet.includes(tag));

  const triggerLabel =
    tagsSet.length === 0
      ? t("cardTags.edit")
      : t("cardTags.editWithTags", {
          tags: tagsSet.map(setTagName).join(", "),
        });
  const triggerContent = (
    <>
      {tagsSet.length === 0
        ? t("cardTags.title")
        : tagsSet.map((tag) =>
            tag === "reviewed" ? (
              <Badge key={tag} variant="success">
                {isAutoReviewed ? <IconSparkles /> : <IconCheck />}
                {setTagName(tag)}
              </Badge>
            ) : marketplaceByListedTag(tag) ? (
              <MarketplaceListedBadge
                key={tag}
                marketplaceName={marketplaceByListedTag(tag)?.name ?? ""}
                listedAt={marketplaceListings?.[marketplaceByListedTag(tag)?.key ?? "tcgplayer"] ?? ""}
              />
            ) : (
              <Badge key={tag} variant="secondary">
                {setTagName(tag)}
              </Badge>
            ),
          )}
      <IconChevronDown />
    </>
  );

  if (showsAsChip) {
    return (
      <>
        <CardAttributeChip
          label={
            tagsSet.length === 0
              ? t("cardTags.title")
              : tagsSet.map(setTagName).join(", ")
          }
          accessibleName={triggerLabel}
          onClick={() => setSheetOpen(true)}
        />
        <CardDetailActionsSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          title={t("cardTags.title")}
          actions={availableTags.map((tag) => ({
            key: tag,
            label: setTagName(tag),
            icon: tagsSet.includes(tag) ? <IconCheck /> : <span />,
            onSelect: () => toggle(tag),
          }))}
        />
      </>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="shrink-0"
            aria-label={triggerLabel}
          />
        }
      >
        {triggerContent}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {availableTags.map((tag) => (
          <DropdownMenuCheckboxItem
            key={tag}
            checked={tagsSet.includes(tag)}
            onCheckedChange={() => toggle(tag)}
          >
            {setTagName(tag)}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
