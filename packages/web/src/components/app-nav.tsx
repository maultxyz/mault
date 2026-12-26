import { GITHUB_STAR_PILL_CLASS } from "@/lib/constants/ui";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { githubStarsQueryOptions } from "@/features/billing/api/github-stars";
import { useSecondaryRequestsEnabled } from "@/lib/initial-load-context";
import { useCollections } from "@/features/collections/api/use-collections";
import {
  collectionViewPath,
  COLLECTIONS_PATH,
} from "@/lib/constants/collections";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useRole } from "@/hooks/use-role";
import { DISCORD_URL, REPO_URL, SHOP_URL } from "@/lib/constants/links";
import {
  HOME_PATH,
  LIBRARY_NAV_ITEMS_PER_GROUP,
  SIDEBAR_EXPANDED_ITEM_CLASS,
  SIDEBAR_IDLE_ITEM_CLASS,
  SIDEBAR_TOGGLE_ARIA_KEYSHORTCUTS,
} from "@/lib/constants/nav";
import { sidebarItemClassName, useSidebarExpanded } from "@/lib/sidebar-item";
import { useSlidingSidebarSelection } from "@/hooks/use-sliding-sidebar-selection";
import type {
  NavItemDef,
  NavItemWithSubItemsProps,
  NavSubItemProps,
} from "@/lib/interfaces/nav";
import { LOOKING_FOR_PATH } from "@/lib/constants/looking-for-list";
import { STORAGE_PATH } from "@/lib/constants/storage";
import { TRADES_PATH, tradeOfferPath } from "@/lib/constants/trade-offers";
import { recentStorageLocationsQueryOptions } from "@/features/storage/api/storage-locations";
import { usePendingTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { useReservationRequestsToPull } from "@/features/card-reservations/api/use-reservation-requests-to-pull";
import { useOrg } from "@/features/companies/api/use-organization";
import { SORTING_RULES_PATH } from "@/lib/constants/bins";
import { STATS_PATH } from "@/lib/constants/stats";
import {
  BUSINESS_PAGE_VIEW_PATHS,
  BUSINESS_STAGE_ICONS,
  ORDERS_PATH,
  reservationRequestsPath,
} from "@/lib/constants/business";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { cn } from "@/lib/utils";
import {
  IconAdjustments,
  IconLayoutGrid,
  IconAlbum,
  IconArrowsExchange,
  IconArrowsSplit2,
  IconBox,
  IconCalendarClock,
  IconChartBar,
  IconBrandDiscord,
  IconBrandGithub,
  IconCameraSpark,
  IconCash,
  IconDatabaseCog,
  IconHome,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconSettings,
  IconExternalLink,
  IconShoppingCart,
  IconStarFilled,
} from "@tabler/icons-react";
import { useIsSortersPageEnabled } from "@/features/scanner/api/use-sorters-page";
import { SORTERS_OVERVIEW_PATH } from "@/lib/constants/scanner";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useId } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { PlanLockTag } from "@/components/plan-lock-tag";
import { HotkeyHint } from "@/components/hotkey-hint";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import { useCollectionLocks, useLiveSessionCounts } from "@/lib/app-stream";
import { SEARCH_PATH } from "@/lib/constants/search";
import {
  formatCompactNumber,
  STORAGE_LOCATION_SEARCH_PARAM,
} from "@magic-vault/shared";

function CollapsedNavItem({
  icon,
  label,
  activePaths,
  to,
  end,
  badge,
  disabled,
  tooltip,
  lockTag,
  external,
}: NavItemDef) {
  const { pathname } = useLocation();
  const isAlsoActive = !!activePaths?.some((path) => pathname.startsWith(path));
  const { t } = useTranslation("common");
  const descriptionId = useId();
  const accessibleLabel = [label, lockTag, badge && t("a11y.liveSession")]
    .filter(Boolean)
    .join(", ");
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label={accessibleLabel}
        aria-describedby={disabled && tooltip ? descriptionId : undefined}
        render={
          disabled ? (
            <span
              role="link"
              tabIndex={0}
              aria-disabled="true"
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-lg" }),
                "cursor-not-allowed text-foreground/40 hover:bg-transparent hover:text-foreground/40",
              )}
            />
          ) : external ? (
            <a
              href={to}
              target="_blank"
              rel="noreferrer"
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-lg" }),
                SIDEBAR_IDLE_ITEM_CLASS,
              )}
            />
          ) : (
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                sidebarItemClassName({ isActive: isActive || isAlsoActive, size: "icon-lg" })
              }
            />
          )
        }
      >
        <span className="relative">
          {icon}
          {badge && (
            <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-success ring-1 ring-sidebar" />
          )}
        </span>
      </TooltipTrigger>
      {disabled && tooltip && (
        <span id={descriptionId} hidden>
          {tooltip}
        </span>
      )}
      <TooltipContent side="right">
        {lockTag ? (
          <span className="flex items-center gap-1.5">
            {label}
            <PlanLockTag label={lockTag} />
          </span>
        ) : disabled ? (
          tooltip
        ) : (
          label
        )}
      </TooltipContent>
    </Tooltip>
  );
}

function CollapsedNavItemWithSubItems({
  activePaths,
  to,
  end,
  icon,
  label,
  subItems,
}: NavItemWithSubItemsProps) {
  const { pathname } = useLocation();
  const isAlsoActive = !!activePaths?.some((path) => pathname.startsWith(path));
  const { t } = useTranslation("collections");
  const { t: tCommon } = useTranslation("common");
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        openOnHover
        delay={150}
        closeDelay={100}
        nativeButton={false}
        role="link"
        render={
          <NavLink
            to={to}
            end={end}
            className={({ isActive }) =>
              sidebarItemClassName({ isActive: isActive || isAlsoActive, size: "icon-lg" })
            }
          />
        }
      >
        {icon}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="right"
        align="start"
        sideOffset={8}
        className="w-56"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          {subItems.length > 0 ? (
            subItems.map((sub) => (
              <DropdownMenuItem
                key={sub.key}
                onClick={() => {
                  sub.onClick?.();
                  navigate(sub.to);
                }}
              >
                {sub.icon}
                {sub.groupLabel && <span className="sr-only">{`${sub.groupLabel}: `}</span>}
                <span className="flex-1 truncate">{sub.label}</span>
                {sub.badge && (
                  <>
                    <span className="shrink-0 size-1.5 rounded-full bg-success" />
                    <span className="sr-only">{tCommon("a11y.liveSession")}</span>
                  </>
                )}
              </DropdownMenuItem>
            ))
          ) : (
            <p className="px-2 py-1.5 text-xs text-foreground/70">
              {t("noCollectionsYet")}
            </p>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ExpandedNavItem({
  activePaths,
  to,
  icon,
  label,
  end,
  badge,
  disabled,
  tooltip,
  lockTag,
  external,
}: NavItemDef) {
  const { pathname } = useLocation();
  const isAlsoActive = !!activePaths?.some((path) => pathname.startsWith(path));
  const { t } = useTranslation("common");
  const descriptionId = useId();
  const inner = (
    <>
      <span className="relative shrink-0">
        {icon}
        {badge && (
          <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-success ring-1 ring-sidebar" />
        )}
      </span>
      <span className="truncate">{label}</span>
      {badge && <span className="sr-only">{t("a11y.liveSession")}</span>}
      {lockTag && <PlanLockTag label={lockTag} className="ml-auto" />}
    </>
  );

  if (disabled) {
    return (
      <Tooltip>
        <TooltipTrigger
          aria-describedby={tooltip ? descriptionId : undefined}
          render={
            <span
              role="link"
              tabIndex={0}
              aria-disabled="true"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                SIDEBAR_EXPANDED_ITEM_CLASS,
                "cursor-not-allowed text-foreground/40 hover:bg-transparent hover:text-foreground/40",
              )}
            />
          }
        >
          {inner}
        </TooltipTrigger>
        {tooltip && (
          <span id={descriptionId} hidden>
            {tooltip}
          </span>
        )}
        <TooltipContent side="right">{tooltip}</TooltipContent>
      </Tooltip>
    );
  }

  if (external) {
    return (
      <a
        href={to}
        target="_blank"
        rel="noreferrer"
        className={cn(
          buttonVariants({ variant: "ghost" }),
          SIDEBAR_IDLE_ITEM_CLASS,
          SIDEBAR_EXPANDED_ITEM_CLASS,
        )}
      >
        {inner}
      </a>
    );
  }

  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(sidebarItemClassName({ isActive: isActive || isAlsoActive }), SIDEBAR_EXPANDED_ITEM_CLASS)
      }
    >
      {inner}
    </NavLink>
  );
}

function SubItem({
  to,
  activePaths,
  label,
  icon,
  groupLabel,
  badge,
  onClick,
}: NavSubItemProps) {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const isAlsoActive = !!activePaths?.some((path) => pathname.startsWith(path));
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-2 pl-9 pr-2 py-1 rounded-lg text-xs transition-colors",
          isActive || isAlsoActive
            ? "bg-sidebar-selected font-medium text-primary"
            : "text-sidebar-foreground hover:bg-sidebar-accent",
        )
      }
    >
      {icon && <span className="shrink-0 text-foreground/70 [&_svg]:size-3">{icon}</span>}
      {groupLabel && <span className="sr-only">{`${groupLabel}: `}</span>}
      <span className="truncate flex-1">{label}</span>
      {badge && (
        <>
          <span className="shrink-0 size-1.5 rounded-full bg-success" />
          <span className="sr-only">{t("a11y.liveSession")}</span>
        </>
      )}
    </NavLink>
  );
}

export function AppNav() {
  const { t, i18n } = useTranslation("common");
  const { t: tBusiness } = useTranslation("business");
  const businessStages = useBusinessStages();
  const areSecondaryRequestsEnabled = useSecondaryRequestsEnabled();
  const { data: githubStars } = useQuery(
    githubStarsQueryOptions(areSecondaryRequestsEnabled),
  );
  const formattedStars =
    githubStars != null
      ? formatCompactNumber(githubStars, i18n.language)
      : null;
  const githubLabel =
    githubStars != null
      ? `${t("nav.githubAriaLabel")} (${t("nav.githubStars", { count: githubStars })})`
      : t("nav.githubAriaLabel");
  const { isStaff } = useRole();
  const isSortersPageEnabled = useIsSortersPageEnabled();
  const { planLockFor } = usePlanLockedPath();
  const planGated = (path: string) => {
    const lock = planLockFor(path);
    return lock
      ? { disabled: lock.isDisabled, lockTag: lock.tag, tooltip: lock.tag }
      : {};
  };
  const { collections, activeCollection } = useCollections();
  const navRef = useSlidingSidebarSelection<HTMLElement>();
  const { activeOrg } = useOrg();
  const storageLock = planLockFor(STORAGE_PATH);
  const showsStorageLocations = !storageLock?.isDisabled;
  const recentStorageOptions = recentStorageLocationsQueryOptions(activeOrg?.id);
  const { data: recentStorageLocations = [] } = useQuery({
    ...recentStorageOptions,
    enabled:
      recentStorageOptions.enabled !== false &&
      areSecondaryRequestsEnabled &&
      showsStorageLocations,
  });
  const pendingTradeOffers = usePendingTradeOffers();
  const reservationRequestsToPull = useReservationRequestsToPull();
  const { locks, currentUserId } = useCollectionLocks();

  const [expanded, setExpanded] = useSidebarExpanded();

  const toggle = useCallback(() => {
    setExpanded(!expanded);
  }, [expanded, setExpanded]);

  useHotkeys({ toggleSidebar: toggle });

  const sidebarToggleLabel = expanded
    ? t("nav.collapseSidebar")
    : t("nav.expandSidebar");

  const liveCounts = useLiveSessionCounts();

  const hasLiveSessions = !!(
    currentUserId &&
    Object.entries(liveCounts).some(
      ([guid, count]) => locks[guid]?.userId === currentUserId && count > 0,
    )
  );

  const monitorCollections = [...collections].sort((a, b) => {
    const aLive = !!locks[a.guid];
    const bLive = !!locks[b.guid];
    if (aLive !== bLive) return aLive ? -1 : 1;
    return 0;
  });

  const navItems: NavItemDef[] = [
    {
      to: HOME_PATH,
      activePaths: [SEARCH_PATH],
      icon: <IconHome size={16} />,
      label: t("nav.home"),
    },
    {
      to: "/app",
      icon: <IconCameraSpark size={16} />,
      label: t("nav.scanner"),
      end: true,
    },
    ...(isSortersPageEnabled
      ? [
          {
            to: SORTERS_OVERVIEW_PATH,
            icon: <IconLayoutGrid size={16} />,
            label: t("nav.sorters"),
          },
        ]
      : []),
    {
      to: COLLECTIONS_PATH,
      activePaths: [STORAGE_PATH, TRADES_PATH, LOOKING_FOR_PATH],
      icon: <IconAlbum size={16} />,
      label: t("nav.library"),
      badge: hasLiveSessions,
      subItems: [
        ...monitorCollections.slice(0, LIBRARY_NAV_ITEMS_PER_GROUP).map((c) => ({
          key: c.guid,
          to:
            c.guid === activeCollection?.guid
              ? "/app"
              : collectionViewPath(c.guid),
          label: c.name,
          icon: <IconAlbum aria-hidden />,
          groupLabel: t("nav.collections"),
          badge: !!locks[c.guid],
        })),
        ...(showsStorageLocations ? recentStorageLocations : []).map((location) => ({
          key: location.guid,
          to: `${STORAGE_PATH}?${new URLSearchParams({ [STORAGE_LOCATION_SEARCH_PARAM]: location.guid })}`,
          label: location.name,
          icon: <IconBox aria-hidden />,
          groupLabel: t("nav.storage"),
        })),
        ...[
          ...pendingTradeOffers.map((offer) => ({
            key: offer.guid,
            to: tradeOfferPath(offer.guid),
            label: t("nav.tradeOfferFrom", { name: offer.guestName }),
            icon: <IconArrowsExchange aria-hidden />,
          })),
          ...reservationRequestsToPull.map((group) => ({
            key: group.requestGuid,
            to: reservationRequestsPath([group.requestGuid]),
            label: t("nav.reservationFrom", { name: group.guestName }),
            icon: <IconCalendarClock aria-hidden />,
          })),
        ].slice(0, LIBRARY_NAV_ITEMS_PER_GROUP),
      ],
    },
    {
      to: SORTING_RULES_PATH,
      icon: <IconArrowsSplit2 size={16} />,
      label: t("nav.sortingRules"),
    },
    {
      to: STATS_PATH,
      icon: <IconChartBar size={16} />,
      label: t("nav.stats"),
    },
    {
      to: ORDERS_PATH,
      icon: <IconCash size={16} />,
      label: t("nav.intake"),
      ...planGated(ORDERS_PATH),
      subItems: planLockFor(ORDERS_PATH)
        ? undefined
        : businessStages.map(({ stage, path, views }) => {
            const StageIcon = BUSINESS_STAGE_ICONS[stage];
            return {
              key: stage,
              to: path,
              activePaths: views.map((view) => BUSINESS_PAGE_VIEW_PATHS[view]),
              label: tBusiness(`stages.${stage}`),
              icon: <StageIcon aria-hidden />,
            };
          }),
    },
    {
      to: "/app/calibrate",
      icon: <IconAdjustments size={16} />,
      label: t("nav.calibrate"),
    },
    {
      to: SETTINGS_PATHS.root,
      icon: <IconSettings size={16} />,
      label: t("nav.settings"),
    },
    ...(isStaff
      ? [
          {
            to: "/app/admin",
            icon: <IconDatabaseCog size={16} />,
            label: t("nav.admin"),
          },
        ]
      : []),
  ];

  return (
    <aside
      className={cn(
        "pt-8 pb-2 flex-none flex flex-col h-full gap-0.5 overflow-hidden transition-[width] duration-200",
        expanded ? "w-52 items-stretch" : "w-10 items-center",
      )}
    >
      <nav
        ref={navRef}
        aria-label={t("a11y.mainNavigation")}
        className={cn(
          "flex flex-col flex-1 gap-0.5 min-h-0 overflow-y-auto",
          expanded ? "items-stretch" : "items-center",
        )}
      >
        {navItems.map((item) => {
          if (!expanded) {
            if (item.subItems) {
              return (
                <CollapsedNavItemWithSubItems
                  key={item.to}
                  {...item}
                  subItems={item.subItems}
                />
              );
            }
            return <CollapsedNavItem key={item.to} {...item} />;
          }

          return (
            <div
              key={item.to}
              className="mx-1"
              data-tour={item.to === ORDERS_PATH ? "business-nav" : undefined}
            >
              <ExpandedNavItem {...item} />
              {item.subItems && item.subItems.length > 0 && (
                <div className="mt-0.5 flex flex-col gap-0.5">
                  {item.subItems.map((sub) => (
                    <SubItem
                      key={sub.key}
                      to={sub.to}
                      activePaths={sub.activePaths}
                      label={sub.label}
                      icon={sub.icon}
                      groupLabel={sub.groupLabel}
                      badge={sub.badge}
                      onClick={sub.onClick}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <a
        href={SHOP_URL}
        target="_blank"
        rel="noreferrer"
        title={t("nav.cartAriaLabel")}
        aria-label={t("nav.cartAriaLabel")}
        className={cn(
          buttonVariants({
            variant: "ghost",
            size: `${expanded ? "default" : "icon-lg"}`,
          }),
          SIDEBAR_IDLE_ITEM_CLASS,
          expanded && "mx-2 justify-start gap-2.5 px-2.5 border-0",
        )}
      >
        <IconShoppingCart size={16} />
        {expanded && (
          <>
            <span className="truncate">{t("nav.cart")}</span>
            <IconExternalLink size={14} aria-hidden className="ml-auto shrink-0 text-foreground/70" />
          </>
        )}
      </a>
      <a
        href={REPO_URL}
        target="_blank"
        rel="noreferrer"
        title={githubLabel}
        aria-label={githubLabel}
        className={cn(
          buttonVariants({
            variant: "ghost",
            size: `${expanded ? "default" : "icon-lg"}`,
          }),
          SIDEBAR_IDLE_ITEM_CLASS,
          expanded && "mx-2 justify-start gap-2.5 px-2.5 border-0",
        )}
      >
        <IconBrandGithub size={16} />
        {expanded && (
          <>
            <span className="truncate">{t("nav.github")}</span>
            {githubStars != null && (
              <span className={cn(GITHUB_STAR_PILL_CLASS, "ml-auto")}>
                <IconStarFilled className="size-3 text-warning-foreground" />
                {formattedStars}
              </span>
            )}
          </>
        )}
      </a>
      <a
        href={DISCORD_URL}
        target="_blank"
        rel="noreferrer"
        title={t("nav.discordAriaLabel")}
        aria-label={t("nav.discordAriaLabel")}
        className={cn(
          buttonVariants({
            variant: "ghost",
            size: `${expanded ? "default" : "icon-lg"}`,
          }),
          SIDEBAR_IDLE_ITEM_CLASS,
          expanded && "mx-2 justify-start gap-2.5 px-2.5 border-0",
        )}
      >
        <IconBrandDiscord size={16} />
        {expanded && (
          <span className="truncate">{t("nav.discord")}</span>
        )}
      </a>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              onClick={toggle}
              className={cn(
                SIDEBAR_IDLE_ITEM_CLASS,
                expanded && "mx-2 justify-start gap-2.5 px-2.5 border-0",
              )}
              size={expanded ? "default" : "icon-lg"}
              variant="ghost"
              aria-expanded={expanded}
              aria-keyshortcuts={SIDEBAR_TOGGLE_ARIA_KEYSHORTCUTS}
              aria-label={sidebarToggleLabel}
            />
          }
        >
          {expanded ? (
            <>
              <IconLayoutSidebarLeftCollapse size={16} />
              {t("nav.collapse")}
            </>
          ) : (
            <IconLayoutSidebarLeftExpand size={16} />
          )}
        </TooltipTrigger>
        <TooltipContent side="right">
          <span className="flex items-center gap-1.5">
            {sidebarToggleLabel}
            <HotkeyHint id="toggleSidebar" />
          </span>
        </TooltipContent>
      </Tooltip>
    </aside>
  );
}
