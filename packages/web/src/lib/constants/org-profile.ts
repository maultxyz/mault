import {
  EMPTY_CARD_FILTERS,
  type CollectionCardsQuery,
  type OrgProfileLinkKind,
} from "@magic-vault/shared";
import {
  IconBrandBluesky,
  IconBrandDiscord,
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandTiktok,
  IconBrandTwitch,
  IconBrandX,
  IconBrandYoutube,
  IconBuildingStore,
  IconCards,
  IconDeviceTv,
  IconLink,
  IconShoppingBag,
  IconWorld,
} from "@tabler/icons-react";
import type { SettingsSectionSkeletonProps } from "@/lib/interfaces/skeletons";
import type { ComponentType } from "react";

export const ORG_PROFILE_SETTINGS_QUERY_KEY = "org-profile";
export const ORG_PROFILE_ROUTE_SEGMENT_PARAM = "profileSegment";
export const ORG_PROFILE_ROUTE_PATH = `/:${ORG_PROFILE_ROUTE_SEGMENT_PARAM}`;
export const ORG_PROFILE_PUBLIC_SHOWCASE_PAGE = 1;
export const ORG_PROFILE_PICKER_PAGE_SIZE = 24;
export const ORG_PROFILE_PICKER_SEARCH_MAX_LENGTH = 100;
export const ORG_PROFILE_PICKER_SKELETON_COUNT = 12;
export const ORG_PROFILE_SKELETON_LINK_COUNT = 3;
export const ORG_PROFILE_SKELETON_SHOWCASE_COUNT = 6;
export const ORG_PROFILE_SKELETON_SOCIAL_COUNT = 4;
export const ORG_PROFILE_PUBLIC_PAGE_CLASS = "flex min-h-dvh flex-col bg-background outline-none";
export const ORG_PROFILE_PUBLIC_COLUMN_CLASS =
  "mx-auto my-auto flex w-full max-w-md flex-col gap-8 px-4 pt-2 pb-12";
export const ORG_PROFILE_PUBLIC_LAYOUT_CLASS =
  "mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-2 pb-12 md:gap-16 md:pt-6 md:pb-16 lg:px-6";
export const ORG_PROFILE_PUBLIC_INTRO_CLASS = "flex min-w-0 flex-col gap-8";
export const ORG_PROFILE_PUBLIC_INTRO_WITH_ACTIONS_CLASS =
  "md:grid md:grid-cols-[minmax(0,1fr)_19rem] md:items-start md:gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16";
export const ORG_PROFILE_PUBLIC_BAR_CLASS =
  "sticky top-0 z-30 border-b border-transparent bg-background pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 transition-colors data-[scrolled=true]:border-border motion-reduce:transition-none";
export const ORG_PROFILE_PUBLIC_NAME_CLASS =
  "font-heading text-3xl leading-tight font-bold tracking-tight text-balance break-words md:text-4xl md:leading-tight";
export const ORG_PROFILE_PINNED_NAME_SCALE = 0.5;
export const ORG_PROFILE_PINNED_NAME_GAP_PX = 10;
export const ORG_PROFILE_PUBLIC_HEADING_CLASS =
  "font-heading text-xl font-bold tracking-tight md:text-2xl";
export const ORG_PROFILE_PUBLIC_ACTIONS_HEADING_CLASS = "font-heading text-base font-semibold";
export const ORG_PROFILE_PUBLIC_SHOWCASE_GRID_CLASS = "grid gap-2.5 md:gap-4 lg:gap-5";
export const ORG_PROFILE_PUBLIC_SHOWCASE_COLUMNS: readonly { maxCards: number; className: string }[] = [
  { maxCards: 4, className: "grid-cols-2 md:grid-cols-4" },
  { maxCards: 5, className: "grid-cols-3 md:grid-cols-5" },
  { maxCards: Infinity, className: "grid-cols-3 md:grid-cols-4 lg:grid-cols-6" },
];
export const ORG_PROFILE_PUBLIC_SHOP_CLASS =
  "group/link flex items-center gap-3 rounded-card border bg-card p-3.5 outline-none transition-colors hover:border-primary hover:bg-foreground/3 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";
export const ORG_PROFILE_PUBLIC_LINK_CLASS =
  "flex min-h-12 items-center gap-3 px-3.5 py-2.5 outline-none transition-colors hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset motion-reduce:transition-none";
export const ORG_PROFILE_PUBLIC_CONTACT_LINK_CLASS =
  "inline-flex min-h-6 max-w-full items-start gap-2 rounded-sm py-0.5 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";
export const ORG_PROFILE_MAPS_SEARCH_URL = "https://www.google.com/maps/search/?api=1&query=";
export const ORG_PROFILE_PUBLIC_SOCIAL_LINK_CLASS =
  "flex size-11 items-center justify-center rounded-full border text-foreground outline-none transition-colors hover:border-primary hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";
export const ORG_PROFILE_SOCIAL_LINK_KINDS: readonly OrgProfileLinkKind[] = [
  "instagram",
  "tiktok",
  "youtube",
  "x",
  "bluesky",
  "facebook",
  "twitch",
  "discord",
];
export const DEFAULT_ORG_PROFILE_LINK_KIND: OrgProfileLinkKind = "website";

export const ORG_PROFILE_PICKER_BASE_QUERY: CollectionCardsQuery = {
  search: "",
  sort: null,
  filters: EMPTY_CARD_FILTERS,
  grouped: false,
};

export const ORG_PROFILE_LINK_KIND_ICONS: Record<
  OrgProfileLinkKind,
  ComponentType<{ className?: string }>
> = {
  website: IconWorld,
  tcgplayer: IconCards,
  cardmarket: IconBuildingStore,
  ebay: IconShoppingBag,
  whatnot: IconDeviceTv,
  instagram: IconBrandInstagram,
  tiktok: IconBrandTiktok,
  youtube: IconBrandYoutube,
  x: IconBrandX,
  bluesky: IconBrandBluesky,
  facebook: IconBrandFacebook,
  twitch: IconBrandTwitch,
  discord: IconBrandDiscord,
  other: IconLink,
};

export const ORG_PROFILE_SETTINGS_SKELETON_SECTIONS: readonly SettingsSectionSkeletonProps[] = [
  { fields: 1, hasDescription: false },
  { fields: 1 },
  { fields: 2 },
  { fields: 2, hasAction: true },
  { fields: 2, hasAction: true },
  { fields: 1, hasDescription: false },
];
