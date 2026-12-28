import { CompactPrice } from "@/components/compact-value";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { WatcherStack } from "@/components/ui/watcher-stack";
import { CollectionLanguages } from "@/features/collections/components/collection-languages";
import { CollectionPreviewStack } from "@/features/collections/components/collection-preview-stack";
import { CollectionShareLinksMenu } from "@/features/collections/components/collection-share-links-menu";
import { ReleaseSessionButton } from "@/features/collections/components/release-session-button";
import { ScanningPill } from "@/features/collections/components/scanning-pill";
import { ShareMonitorLinkDialog } from "@/features/collections/components/share-monitor-link-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { StaticValueSparkline } from "@/features/cards/components/static-value-sparkline";
import { ValueChangeText } from "@/features/library/components/value-change-text";
import { COLLECTION_HEADER_VALUE_SPARKLINE } from "@/lib/constants/library";
import { useShiftClick } from "@/hooks/use-shift-click";
import {
  collectionViewPath,
  COLLECTION_TILE_ACTIVE_CLASS,
  COLLECTION_TILE_CLASS,
  COLLECTION_TILE_LIVE_CLASS,
  COLLECTION_TILE_SELECTED_CLASS,
} from "@/lib/constants/collections";
import { controlCardsPath } from "@/lib/constants/control-cards";
import type { CollectionTileProps } from "@/lib/interfaces/collections";
import { cn } from "@/lib/utils";
import {
  IconDots,
  IconEdit,
  IconEraser,
  IconPlayerPlay,
  IconQrcode,
  IconShare,
  IconTrash,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { orgOverviewQueryOptions } from "@/features/collections/api/org-overview";
import { useOrg } from "@/features/companies/api/use-organization";
import { CARD_TILE_SELECT_CHECKBOX_VISIBILITY_CLASS } from "@/lib/constants/card-grid";
import { modifierClickSelectHandlers } from "@/lib/modifier-click-select";
import { PrivateLockIcon } from "@/components/private-lock-icon";

export function CollectionTile({
  collection,
  isActive,
  isActivating,
  isMutating,
  scannerLock,
  isOwnSession,
  watchers,
  isSelected,
  onToggleSelect,
  onActivate,
  onEdit,
  onEmpty,
  onDelete,
  change,
}: CollectionTileProps) {
  const { t } = useTranslation("collections");
  const { t: tScanner } = useTranslation("scanner");
  const { t: tHome } = useTranslation("home");
  const viewPath = isActive ? "/app" : collectionViewPath(collection.guid);
  const hasLiveInfo = (scannerLock && !isOwnSession) || watchers.length > 0;
  const { onMouseDown: onSelectMouseDown, consumeShift } = useShiftClick();
  const navigate = useNavigate();
  const { activeOrg } = useOrg();
  const { data: overview } = useQuery(orgOverviewQueryOptions(activeOrg?.id));
  const value = overview?.collectionValues[collection.guid];
  const [isShareLinkDialogOpen, setIsShareLinkDialogOpen] = useState(false);

  return (
    <article
      {...modifierClickSelectHandlers(onToggleSelect)}
      className={cn(
        COLLECTION_TILE_CLASS,
        isSelected
          ? COLLECTION_TILE_SELECTED_CLASS
          : scannerLock
            ? COLLECTION_TILE_LIVE_CLASS
            : isActive && COLLECTION_TILE_ACTIVE_CLASS,
      )}
    >
      <Link to={viewPath} tabIndex={-1} aria-hidden="true" className="block">
        <CollectionPreviewStack images={collection.previewImages} />
      </Link>
      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {scannerLock ? (
            <ScanningPill isOwn={isOwnSession} />
          ) : (
            isActive && (
              <Badge variant="success" className="shadow-sm">
                <span className="size-1.5 rounded-full bg-success" />
                {t("page.activeBadge")}
              </Badge>
            )
          )}
        </div>
        <span
          role="presentation"
          className={cn(
            "pointer-events-auto flex size-6 items-center justify-center rounded-md bg-card/95 shadow-sm",
            CARD_TILE_SELECT_CHECKBOX_VISIBILITY_CLASS,
          )}
          onMouseDown={onSelectMouseDown}
          onClick={(e) => {
            e.preventDefault();
            onToggleSelect(consumeShift() || e.shiftKey);
          }}
        >
          <Checkbox
            checked={isSelected}
            aria-label={t("selection.select", { name: collection.name })}
            onClick={(e) => e.stopPropagation()}
            onCheckedChange={() => onToggleSelect(consumeShift())}
          />
        </span>
      </div>
      {hasLiveInfo && (
        <div className="absolute top-20 left-2 flex items-center gap-1.5 rounded-full bg-card/95 p-1 shadow-sm">
          {scannerLock && !isOwnSession && (
            <InitialsAvatar
              name={scannerLock.displayName}
              variant="scanner"
              size="sm"
              tooltip={tScanner("isScanningTooltip", {
                name: scannerLock.displayName,
              })}
            />
          )}
          {watchers.length > 0 && <WatcherStack watchers={watchers} />}
        </div>
      )}

      <div className="flex flex-col gap-0.5 border-t px-3 py-2">
        <div className="flex items-center gap-2">
          <Link
            to={viewPath}
            className="min-w-0 flex-1 truncate rounded-sm text-sm font-semibold hover:underline"
          >
            {collection.name}
          </Link>
          <PrivateLockIcon isPrivate={collection.isPrivate} />
          {isOwnSession && <ReleaseSessionButton guid={collection.guid} />}
          <CollectionShareLinksMenu
            collectionGuid={collection.guid}
            collectionName={collection.name}
            onManage={() => setIsShareLinkDialogOpen(true)}
          />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("page.actions", { name: collection.name })}
                  disabled={isMutating}
                  data-tour="edit-collection"
                >
                  <IconDots />
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setIsShareLinkDialogOpen(true)}>
                <IconShare />
                {t("page.shareLink")}
              </DropdownMenuItem>
              {!isActive && (
                <DropdownMenuItem disabled={isActivating} onClick={onActivate}>
                  <IconPlayerPlay />
                  {t("page.setActiveCollection")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => navigate(controlCardsPath({ collectionGuid: collection.guid }))}
              >
                <IconQrcode />
                {t("page.printControlCard")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onEdit}>
                <IconEdit />
                {t("page.edit")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onEmpty}>
                <IconEraser />
                {t("emptyCollection")}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <IconTrash />
                {t("deleteCollection")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="min-w-0 truncate text-xs text-foreground/70 tabular-nums">
          {t("page.cardCount", { count: collection.cardCount })} ·{" "}
          {collection.sortsByGame
            ? t("page.allGames")
            : collection.game
              ? collection.game.name
              : t("page.noGame")}
        </p>
        <CollectionLanguages collection={collection} />
        {(value != null || change) && (
          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-col">
              {value != null && (
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  <CompactPrice value={value} />
                </span>
              )}
              {change?.isLoading ? (
                <Skeleton className="mt-0.5 h-3 w-14 rounded-sm" />
              ) : change?.change && change.change.direction !== "flat" ? (
                <>
                  <ValueChangeText change={change.change} />
                  <span className="sr-only">{change.label}</span>
                </>
              ) : change ? (
                <span className="text-xs text-foreground/70">{tHome("library.noChange")}</span>
              ) : null}
            </div>
            {change?.isLoading ? (
              <Skeleton className="rounded-sm" style={{ width: COLLECTION_HEADER_VALUE_SPARKLINE.width, height: COLLECTION_HEADER_VALUE_SPARKLINE.height }} />
            ) : change && change.values.length > 1 ? (
              <StaticValueSparkline values={change.values} dimensions={COLLECTION_HEADER_VALUE_SPARKLINE} />
            ) : null}
          </div>
        )}
      </div>
      <ShareMonitorLinkDialog
        collectionGuid={collection.guid}
        open={isShareLinkDialogOpen}
        onOpenChange={setIsShareLinkDialogOpen}
      />
    </article>
  );
}
