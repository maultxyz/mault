import { MenuSearchField } from "@/components/menu-search-field";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useHasIntakeHistory } from "@/features/business/api/use-has-intake-history";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { BuyStartDialog } from "@/features/business/components/buy-start-dialog";
import { useScannerBuyStartBarHidden } from "@/features/business/lib/scanner-buy-start-bar";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useActiveCollectionSessionActions } from "@/features/collections/api/use-active-collection-session-actions";
import { useCollections } from "@/features/collections/api/use-collections";
import { CollectionGameBadge } from "@/features/collections/components/collection-game-badge";
import { CreateCollectionDialog } from "@/features/collections/components/create-collection-dialog";
import { useOrg } from "@/features/companies/api/use-organization";
import { gamesQueryOptions } from "@/features/games/api/games";
import { useCollectionLocks } from "@/lib/app-stream";
import { useMenuSearch } from "@/hooks/use-menu-search";
import { COLLECTIONS_PATH } from "@/lib/constants/collections";
import { MENU_SCROLL_LIST_CLASS } from "@/lib/constants/ui";
import {
  IconAlbum,
  IconCheck,
  IconCoins,
  IconEye,
  IconEdit,
  IconLoader2,
  IconLock,
  IconPlus,
  IconSelector,
  IconShare,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PrivateLockIcon } from "@/components/private-lock-icon";

export function CollectionMenu() {
  const { t } = useTranslation(["collections", "common", "business"]);
  const navigate = useNavigate();
  const { activeOrg } = useOrg();
  const {
    collections,
    activeCollection,
    isActivating,
    isMutating,
    activateCollection,
  } = useCollections();
  const { isLoading } = useQuery({
    ...collectionsQueryOptions,
    enabled: !!activeOrg,
  });
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const hasActiveGames = games.some((game) => game.isActive);
  const { isLockedByOther } = useCollectionLocks();
  const { isSharing, copyMonitorLink } = useActiveCollectionSessionActions();
  const [createOpen, setCreateOpen] = useState(false);
  const [startBuyOpen, setStartBuyOpen] = useState(false);
  const { canStartBuy } = useOpenBuy(activeCollection?.guid);
  const hasIntakeHistory = useHasIntakeHistory(activeOrg?.id, canStartBuy);
  const [isBuyStartBarHidden, setBuyStartBarHidden] = useScannerBuyStartBarHidden();
  const {
    isMenuOpen,
    searchQuery,
    setSearchQuery,
    searchInputRef,
    handleMenuOpenChange,
    handleMenuOpenChangeComplete,
    closeMenu,
    matchesSearch,
  } = useMenuSearch();

  if (isLoading) {
    return (
      <SkeletonStatus className="flex h-10 w-40 items-center gap-1.5 px-1 md:h-7">
        <Skeleton className="size-4.5 shrink-0 rounded-sm" />
        <Skeleton className="h-3.5 flex-1" />
        <Skeleton className="size-3.5 shrink-0 rounded-sm" />
      </SkeletonStatus>
    );
  }

  const activeIsLockedByOther =
    !!activeCollection && isLockedByOther(activeCollection.guid);
  const matchingCollections = collections.filter((collection) =>
    matchesSearch(collection.name),
  );
  const activateFirstMatch = () => {
    const firstAvailable = matchingCollections.find(
      (collection) => !isLockedByOther(collection.guid),
    );
    if (!firstAvailable || isActivating) return;
    activateCollection(firstAvailable.guid);
    closeMenu();
  };

  return (
    <>
      <DropdownMenu
        open={isMenuOpen}
        onOpenChange={handleMenuOpenChange}
        onOpenChangeComplete={handleMenuOpenChangeComplete}
      >
        <DropdownMenuTrigger
          aria-haspopup="dialog"
          render={
            <Button
              variant="ghost"
              data-tour="collection-switcher"
              className="max-w-80 min-w-0 shrink gap-1.5 px-1 hover:bg-sidebar-accent aria-expanded:bg-sidebar-accent"
            >
              <span className="grid size-4.5 shrink-0 place-items-center rounded-sm bg-foreground text-2xs font-bold text-background">
                {isActivating ? (
                  <IconLoader2 className="size-3 animate-spin" />
                ) : activeCollection ? (
                  activeCollection.name[0].toUpperCase()
                ) : (
                  <IconAlbum className="size-3" />
                )}
              </span>
              <span className="truncate font-semibold text-foreground">
                {activeCollection?.name ?? t("switcher.noCollectionSelected")}
              </span>
              {activeCollection && (
                <CollectionGameBadge collection={activeCollection} />
              )}
              {activeIsLockedByOther && (
                <IconLock
                  role="img"
                  aria-label={t("switcher.lockedByOther")}
                  className="size-3 shrink-0 text-warning-foreground"
                />
              )}
              <IconSelector className="size-3.5 text-foreground/70" />
            </Button>
          }
        />
        <DropdownMenuContent
          role="dialog"
          aria-orientation={undefined}
          side="bottom"
          align="start"
          sideOffset={8}
          className="w-80"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t("common:nav.collections")}</DropdownMenuLabel>
            {collections.length > 0 && (
              <MenuSearchField
                inputRef={searchInputRef}
                value={searchQuery}
                onValueChange={setSearchQuery}
                onSubmit={activateFirstMatch}
                placeholder={t("page.searchPlaceholder")}
              />
            )}
            {matchingCollections.length === 0 && (
              <p role="status" className="px-2 py-1.5 text-xs text-foreground/70">
                {collections.length === 0
                  ? t("noCollectionsYet")
                  : t("noMatchingCollections")}
              </p>
            )}
            {matchingCollections.length > 0 && (
              <ScrollArea className={MENU_SCROLL_LIST_CLASS}>
                <div role="menu" aria-label={t("common:nav.collections")}>
                  {matchingCollections.map((collection) => {
                    const lockedByOther = isLockedByOther(collection.guid);
                    return (
                      <DropdownMenuItem
                        key={collection.guid}
                        disabled={lockedByOther || isActivating}
                        onClick={() => activateCollection(collection.guid)}
                      >
                        <span className="flex-1 truncate">{collection.name}</span>
                        <PrivateLockIcon isPrivate={collection.isPrivate} />
                        <CollectionGameBadge collection={collection} />
                        {lockedByOther && (
                          <IconLock
                            size={12}
                            role="img"
                            aria-label={t("switcher.lockedByOther")}
                            className="shrink-0 text-foreground/70"
                          />
                        )}
                        <span className="shrink-0 text-2xs text-foreground/70 tabular-nums">
                          {collection.cardCount}
                        </span>
                        <IconCheck
                          size={14}
                          className={
                            collection.guid === activeCollection?.guid
                              ? "shrink-0 text-primary"
                              : "invisible shrink-0"
                          }
                        />
                        {collection.guid === activeCollection?.guid && (
                          <span className="sr-only">{t("page.activeBadge")}</span>
                        )}
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <div role="menu" aria-label={t("common:a11y.moreActions")}>
            <DropdownMenuItem
              disabled={!activeCollection || isSharing}
              onClick={copyMonitorLink}
            >
              {isSharing ? (
                <IconLoader2 size={14} className="animate-spin" />
              ) : (
                <IconShare size={14} />
              )}
              {t("switcher.copyMonitorLink")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate(COLLECTIONS_PATH)}>
              <IconEdit size={14} />
              {t("switcher.manageCollections")}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!hasActiveGames || isMutating}
              title={hasActiveGames ? undefined : t("switcher.noGamesHint")}
              onClick={() => setCreateOpen(true)}
            >
              <IconPlus size={14} />
              {t("newCollection")}
            </DropdownMenuItem>
            {canStartBuy && (
              <DropdownMenuItem onClick={() => setStartBuyOpen(true)}>
                <IconCoins size={14} />
                {t("business:intake.newTitle")}
              </DropdownMenuItem>
            )}
            {canStartBuy && isBuyStartBarHidden && hasIntakeHistory && (
              <DropdownMenuItem onClick={() => setBuyStartBarHidden(false)}>
                <IconEye size={14} />
                {t("business:scannerBuy.startPrompt.show")}
              </DropdownMenuItem>
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <CreateCollectionDialog open={createOpen} onOpenChange={setCreateOpen} />
      <BuyStartDialog
        open={startBuyOpen}
        onOpenChange={setStartBuyOpen}
        defaultCollectionGuid={activeCollection?.guid}
      />
    </>
  );
}
