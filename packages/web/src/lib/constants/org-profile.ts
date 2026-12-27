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
import { PUBLIC_PAGE_TINT_CLASS } from "@/lib/constants/public-cards";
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
export const ORG_PROFILE_PUBLIC_PAGE_CLASS = `flex min-h-dvh flex-col outline-none ${PUBLIC_PAGE_TINT_CLASS}`;
export const ORG_PROFILE_PUBLIC_COLUMN_CLASS =
  "mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pt-2 pb-8 md:pt-4";
export const ORG_PROFILE_PUBLIC_LAYOUT_CLASS =
  "mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-2 pb-10 md:pt-4 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-10 lg:px-6";
export const ORG_PROFILE_PUBLIC_RAIL_CLASS =
  "flex flex-col gap-6 lg:sticky lg:top-14 lg:-mx-2 lg:max-h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:px-2 lg:pt-1 lg:pb-6";
export const ORG_PROFILE_PUBLIC_BAR_CLASS = `sticky top-0 z-30 border-b border-transparent pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 transition-colors data-[scrolled=true]:border-border motion-reduce:transition-none ${PUBLIC_PAGE_TINT_CLASS}`;
export const ORG_PROFILE_PUBLIC_NAME_CLASS =
  "font-heading text-2xl font-bold tracking-tight text-balance break-words";
export const ORG_PROFILE_PINNED_NAME_SCALE = 0.7;
export const ORG_PROFILE_PINNED_NAME_GAP_PX = 10;
export const ORG_PROFILE_PUBLIC_HEADING_CLASS = "font-heading text-base font-semibold";
export const ORG_PROFILE_PUBLIC_SHOWCASE_GRID_CLASS =
  "grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 md:gap-3";
export const ORG_PROFILE_PUBLIC_SHOP_CLASS =
  "group/link flex items-center gap-3 rounded-card border bg-card p-3 shadow-xs outline-none transition hover:-translate-y-0.5 hover:border-primary hover:shadow-popover focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none";
export const ORG_PROFILE_PUBLIC_LINK_CLASS =
  "flex min-h-11 items-center gap-3 px-3 py-2.5 outline-none transition-colors hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset motion-reduce:transition-none";
export const ORG_PROFILE_PUBLIC_CONTACT_LINK_CLASS =
  "inline-flex min-h-6 max-w-full items-start gap-2 rounded-sm py-0.5 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";
export const ORG_PROFILE_MAPS_SEARCH_URL = "https://www.google.com/maps/search/?api=1&query=";
export const ORG_PROFILE_PUBLIC_SOCIAL_LINK_CLASS =
  "flex size-11 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";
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
