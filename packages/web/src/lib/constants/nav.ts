import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { DOWNLOAD_PATH } from "@/lib/constants/download";
import { MOBILE_APP_PATH } from "@/lib/constants/mobile-app";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { SELF_HOST_PATH } from "@/lib/constants/self-host";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { ORDERS_PATH } from "@/lib/constants/business";
import { PRINT_FILES_URL, SHOP_URL } from "@/lib/constants/links";
import { STORAGE_PATH } from "@/lib/constants/storage";
import type { PlanGatedPath, PublicNavEntry, PublicNavLink } from "@/lib/interfaces/nav";

export const LIBRARY_NAV_ITEMS_PER_GROUP = 2;

export const SIDEBAR_IDLE_ITEM_CLASS =
  "text-sidebar-foreground hover:bg-sidebar-accent dark:hover:bg-sidebar-accent aria-expanded:bg-sidebar-accent";
export const TAB_CLASS =
  "relative -mb-px flex h-7 max-md:h-11 min-w-0 max-md:shrink-0 items-center justify-center gap-1.5 border-b-2 border-transparent px-0.5 text-control font-medium whitespace-nowrap transition-colors rounded-t-sm outline-none focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";
export const TAB_ACTIVE_CLASS = "text-foreground";
export const TAB_INACTIVE_CLASS =
  "text-foreground/70 hover:border-border hover:text-foreground";
export const TAB_INDICATOR_CLASS =
  "absolute inset-x-0 -bottom-0.5 h-0.5 origin-left bg-primary";
export const PAGE_TITLE_CLASS =
  "font-heading text-lg font-bold tracking-tight text-foreground";
export const SIDEBAR_SELECTED_ITEM_CLASS =
  "sidebar-selected relative isolate text-primary before:absolute before:inset-0 before:-z-10 before:origin-top-left before:rounded-[inherit] before:bg-sidebar-selected hover:bg-transparent hover:text-primary dark:hover:bg-transparent aria-expanded:bg-transparent aria-expanded:text-primary";
export const SIDEBAR_SELECTED_ITEM_SELECTOR = ".sidebar-selected";
export const SIDEBAR_SELECTED_HIGHLIGHT_PSEUDO_ELEMENT = "::before";
export const SIDEBAR_TOGGLE_ARIA_KEYSHORTCUTS = "[";
export const SIDEBAR_EXPANDED_ITEM_CLASS =
  "w-full justify-start gap-2 px-2 border-0";


export const MOBILE_NAV_TAB_CLASS =
  "flex h-14 flex-col items-center justify-center gap-0.5 text-2xs leading-tight font-medium transition-colors active:bg-sidebar-accent";
export const MOBILE_NAV_SPACE_CLASS =
  "[--mobile-nav-space:calc(3.5rem+1px+env(safe-area-inset-bottom))]";
export const MOBILE_NAV_SCROLL_PADDING_CLASS =
  "pb-[var(--mobile-nav-space,0px)]";
export const SAVE_BAR_SCROLL_CONTAINER_SELECTOR =
  '#main-content [class*="overflow-y-auto"], #main-content [class*="overflow-auto"], [role="dialog"], [role="dialog"] [class*="overflow-y-auto"], [role="dialog"] [class*="overflow-auto"]';
export const SAVE_BAR_SCROLL_CONTAINER_MIN_VIEWPORT_SHARE = 0.4;
export const SAVE_BAR_CLEARANCE_GAP_PX = 16;
export const SAVE_BAR_CLEARANCE_PROPERTY = "--save-bar-clearance";
export const MOBILE_SAVE_BAR_CLASS =
  "bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom)+0.5rem)]";
export const MOBILE_NAV_TAB_ACTIVE_CLASS = "text-primary font-semibold";
export const MOBILE_NAV_TAB_ICON_ACTIVE_CLASS = "bg-sidebar-selected";
export const MOBILE_NAV_TAB_ICON_SIZE = 18;
export const MOBILE_FRAMED_SHELL_CLASS = "pb-[var(--mobile-nav-space,0px)]";
export const MOBILE_FRAMED_PANEL_CLASS =
  "border-t bg-background [--mobile-nav-space:0px]";
export const MOBILE_PLAIN_HEADER_CLASS =
  "flex shrink-0 flex-col gap-2.5 border-b px-4 pt-2.5 pb-2.5 text-foreground";
export const MOBILE_PAGE_TITLE_CLASS =
  "font-heading text-lg font-bold leading-tight tracking-tight text-foreground";
export const MOBILE_PAGE_BODY_CLASS = "flex w-full flex-col gap-5 px-4 pt-4 pb-6";
export const MOBILE_LIST_CLASS =
  "flex shrink-0 flex-col divide-y divide-border overflow-hidden rounded-card border bg-card px-4";
export const MOBILE_LIST_ROW_CLASS =
  "flex min-h-12 w-full items-center gap-3 py-2 text-left text-sm font-medium text-foreground transition-colors active:bg-foreground/6";
export const MOBILE_ICON_TILE_CLASS =
  "flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground/6 text-foreground [&_svg]:size-4";
export const MOBILE_SECTION_LABEL_CLASS =
  "font-heading text-sm leading-tight font-semibold text-foreground";
export const MOBILE_SECTION_CLASS = "flex flex-col gap-2";
export const DEFERRED_SEARCH_INPUT_ICON_CLASS = {
  desktop: "left-2.5",
  mobile: "left-3",
  responsive: "left-2.5 max-md:left-3",
} as const;
export const DEFERRED_SEARCH_INPUT_FIELD_CLASS = {
  desktop: "pl-8",
  mobile: "h-11 rounded-lg pl-10 text-base max-md:pl-10",
  responsive: "pl-8 max-md:pl-10",
} as const;
export const MOBILE_ICON_BUTTON_CLASS =
  "size-10 shrink-0 rounded-lg border-border bg-card text-foreground hover:bg-foreground/6 active:bg-foreground/6 dark:bg-border/30 dark:hover:bg-border/30 aria-expanded:bg-foreground/6 [&_svg:not([class*='size-'])]:size-5";
export const MOBILE_CIRCLE_BUTTON_CLASS =
  "size-10 rounded-lg border-border bg-card text-foreground hover:bg-foreground/6 active:bg-foreground/6 dark:bg-border/30 dark:hover:bg-border/30 [&_svg:not([class*='size-'])]:size-5";
export const MOBILE_PRIMARY_CIRCLE_BUTTON_CLASS =
  "size-10 rounded-lg bg-primary text-primary-foreground hover:bg-primary active:bg-primary-hover [&_svg:not([class*='size-'])]:size-5";
export const MOBILE_PILL_BUTTON_CLASS =
  "h-11 gap-2 rounded-lg px-5 text-sm font-semibold [&_svg:not([class*='size-'])]:size-4";
export const MOBILE_PILL_BUTTON_SM_CLASS =
  "h-9 gap-1.5 rounded-lg px-4 text-sm font-semibold [&_svg:not([class*='size-'])]:size-4";
export const MOBILE_FILTER_CHIP_CLASS =
  "h-9 shrink-0 gap-1.5 rounded-lg px-3.5 text-sm font-medium [&_svg:not([class*='size-'])]:size-4";
export const MOBILE_FILTER_CHIP_ACTIVE_CLASS =
  "border-primary/40 bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary dark:bg-primary/20 dark:hover:bg-primary/20";
export const MOBILE_FILTER_CHIP_IDLE_CLASS =
  "border-border bg-card text-foreground hover:bg-foreground/6 active:bg-foreground/6 dark:bg-border/30 dark:hover:bg-border/30";
export const MOBILE_CARD_CLASS = "overflow-hidden rounded-card border bg-card";
export const THEME_OPTIONS = ["light", "dark", "system"] as const;
export const HOME_PATH = "/app/home";
export const ADMIN_ORGANIZATIONS_PATH = "/app/admin/users";
export const LIBRARY_PATH = "/app/library";
export const MOBILE_HOME_PATH = HOME_PATH;
export const MOBILE_SCAN_PATH = "/app/scan";
export const MOBILE_SCAN_PAIR_PATH = "/app/scan/pair";
export const MOBILE_SCAN_PILE_PATH = "/app/scan/pile";
export const MOBILE_SORTER_PATH = "/app/sorter";
export const CALIBRATE_CAMERA_PATH = "/app/calibrate/scan-region";
export const MOBILE_ACCOUNT_PATH = "/app/me";
export const MOBILE_SETUP_PATH = "/app/setup";
export const ACCOUNT_PATH = "/app/account";
export const ACCOUNT_SETTINGS_PATH = `${ACCOUNT_PATH}/settings`;
export const MOBILE_NAV_HIDDEN_PATTERN = /^\/app\/collections\/[^/]+\/camera\/?$/;
export const MOBILE_IMMERSIVE_PATTERN = /^\/app\/scan\/?$/;
export const PUBLIC_PATH_REDIRECTS: Record<string, string> = {
  ...(IS_HOSTED_INSTANCE ? {} : { [MARKETING_PAGE_PATHS.pricing]: "/" }),
  "/sign-in": "/auth/sign-in",
  "/signin": "/auth/sign-in",
  "/login": "/auth/sign-in",
  "/log-in": "/auth/sign-in",
  "/sign-up": "/auth/sign-up",
  "/signup": "/auth/sign-up",
  "/register": "/auth/sign-up",
};
export const MOBILE_IMMERSIVE_PANEL_CLASS = "bg-black dark:bg-black";

export const PUBLIC_NAV_MENU_TRIGGER_CLASS =
  "h-auto rounded-md text-sm text-foreground/70 hover:bg-foreground/6 hover:text-foreground focus:bg-foreground/6 data-popup-open:bg-foreground/6 data-popup-open:text-foreground data-open:bg-foreground/6 data-open:text-foreground data-active:bg-foreground/6 data-active:font-semibold data-active:text-foreground";
export const PUBLIC_NAV_MENU_LINK_CLASS =
  "px-3 py-2 text-sm font-medium text-foreground/70 hover:bg-foreground/6 hover:text-foreground focus:bg-foreground/6 data-active:bg-foreground/6 data-active:font-semibold data-active:text-foreground";
export const PUBLIC_NAV_ACTIVE_CLASS = "bg-foreground/6 font-semibold text-foreground";
export const PUBLIC_NAV_DRAWER_LINK_CLASS =
  "rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-foreground/6 hover:text-foreground";

export const PUBLIC_NAV_ENTRIES: PublicNavEntry[] = [
  { kind: "link", key: "features", to: "/features" },
  { kind: "link", key: "build", to: "/build" },
  { kind: "link", key: "pricing", to: MARKETING_PAGE_PATHS.pricing, isHostedOnly: true },
  {
    kind: "group",
    key: "hardware",
    links: [
      { key: "shop", to: SHOP_URL, external: true },
      { key: "makerWorld", to: PRINT_FILES_URL, external: true },
    ],
  },
  {
    kind: "group",
    key: "software",
    links: [
      { key: "mobileApp", to: MOBILE_APP_PATH, isHostedOnly: true },
      { key: "download", to: DOWNLOAD_PATH, isHostedOnly: true },
      { key: "selfHost", to: SELF_HOST_PATH },
      { key: "discordBot", to: "/discord-bot" },
      { key: "chromeExtension", to: "/chrome-extension", isHostedOnly: true },
    ],
  },
];

const isPublicNavLinkVisible = (link: PublicNavLink) =>
  !(link.isHostedOnly && !IS_HOSTED_INSTANCE);

export const PUBLIC_NAV_VISIBLE_ENTRIES: PublicNavEntry[] = PUBLIC_NAV_ENTRIES.flatMap<PublicNavEntry>((entry) => {
  if (entry.kind === "link") return isPublicNavLinkVisible(entry) ? [entry] : [];
  return [{ ...entry, links: entry.links.filter(isPublicNavLinkVisible) }];
});

export const PLAN_GATED_PATHS: readonly PlanGatedPath[] = [
  {
    pathPrefix: STORAGE_PATH,
    feature: "storage",
    readOnlyWhenCountKey: "storageLocationCount",
  },
  { pathPrefix: ORDERS_PATH, feature: "businessTools" },
  { pathPrefix: SETTINGS_PATHS.business, feature: "businessTools" },
];

export const SIDEBAR_WIDTH_CLASS = { expanded: "w-52", collapsed: "w-10" } as const;
export const SIDEBAR_WIDTH_TRANSITION_CLASS =
  "transition-[width] duration-200 motion-reduce:transition-none";
export const SIDEBAR_EXPANDED_BY_DEFAULT_MEDIA_QUERY = "(min-width: 80rem)";

export const MOBILE_SWIPE_ACTION_WIDTH_PX = 88;
export const MOBILE_SWIPE_ACTIVATION_PX = 12;

export const ACTIVE_INDICATOR_SLIDE_TIMING: KeyframeAnimationOptions = {
  duration: 220,
  easing: "cubic-bezier(0.16, 1, 0.3, 1)",
};
