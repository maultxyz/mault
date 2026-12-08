import {
  ADMIN_FEATURE_HIGHLIGHT_MEDIA_PATH,
  ADMIN_FEATURE_HIGHLIGHTS_PATH,
  FEATURE_HIGHLIGHT_MEDIA_CONTENT_TYPES,
  FEATURE_HIGHLIGHTS_PATH,
  FEATURE_HIGHLIGHTS_SEEN_PATH,
  FEATURE_HIGHLIGHTS_TIMELINE_PATH,
} from "@magic-vault/shared";
import type {
  FeatureHighlightDiscordPostFormValues,
  FeatureHighlightSlideFormValues,
} from "@/schemas/feature-highlights.schema";

export const FEATURE_HIGHLIGHTS_QUERY_KEY = "feature-highlights";
export const ADMIN_FEATURE_HIGHLIGHTS_QUERY_KEY = [
  "admin",
  "feature-highlights",
] as const;

export const FEATURE_HIGHLIGHTS_API = `/api${FEATURE_HIGHLIGHTS_PATH}`;
export const FEATURE_HIGHLIGHTS_TIMELINE_API = `/api${FEATURE_HIGHLIGHTS_TIMELINE_PATH}`;
export const FEATURE_HIGHLIGHTS_SEEN_API = `/api${FEATURE_HIGHLIGHTS_SEEN_PATH}`;
export const ADMIN_FEATURE_HIGHLIGHTS_API = `/api${ADMIN_FEATURE_HIGHLIGHTS_PATH}`;
export const ADMIN_FEATURE_HIGHLIGHT_MEDIA_API = `/api${ADMIN_FEATURE_HIGHLIGHT_MEDIA_PATH}`;

export const FEATURE_HIGHLIGHTS_DEFERRED_PATH_PATTERN =
  /^\/app(?:\/?$|\/cards\/|\/scan(?:\/|$)|\/sorters?(?:\/|$)|\/calibrate(?:\/|$)|\/monitor\/[^/]+\/camera)/;

export const FEATURE_HIGHLIGHTS_CARD_CLASS =
  "fixed right-4 bottom-8 z-40 flex w-88 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-6rem)] flex-col overflow-y-auto rounded-xl bg-card p-3 shadow-popover ring-1 ring-border outline-none animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:animate-none";

export const FEATURE_HIGHLIGHT_MEDIA_CLASS =
  "aspect-video w-full rounded-lg bg-muted object-contain";

export const FEATURE_HIGHLIGHT_FORM_ID = "feature-highlight-form";

export const FEATURE_HIGHLIGHT_MEDIA_TYPE_OPTIONS = [
  "none",
  "image",
  "video",
] as const;

export const FEATURE_HIGHLIGHT_MEDIA_ACCEPT = Object.keys(
  FEATURE_HIGHLIGHT_MEDIA_CONTENT_TYPES,
).join(",");

export const FEATURE_HIGHLIGHT_PREVIEW_ID = "admin-preview";

export const EMPTY_FEATURE_HIGHLIGHT_SLIDE: FeatureHighlightSlideFormValues = {
  title: "",
  body: "",
  mediaType: "none",
  mediaUrl: "",
  mediaPosterUrl: "",
  mediaAltText: "",
  linkUrl: "",
  linkLabel: "",
};

export const NO_FEATURE_HIGHLIGHT_DISCORD_POST: FeatureHighlightDiscordPostFormValues =
  {
    postsToDiscord: false,
    guildId: null,
    channelId: null,
    roleId: null,
  };

export const FEATURE_HIGHLIGHT_INTERACTIVE_KEY_TARGETS = new Set([
  "INPUT",
  "TEXTAREA",
  "SELECT",
  "VIDEO",
]);

export const FEATURE_HIGHLIGHT_SEEN_MAX_IDS = 50;

export const WHATS_NEW_PATH = "/app/whats-new";
export const FEATURE_HIGHLIGHT_TIMELINE_STALE_MS = 60_000;
export const FEATURE_HIGHLIGHT_TIMELINE_PRELOAD_MARGIN = "400px";
export const FEATURE_HIGHLIGHT_SEEN_VISIBLE_SHARE = 0.5;
export const FEATURE_HIGHLIGHT_SEEN_THRESHOLDS = [0, 0.25, 0.5, 0.75, 1];
export const FEATURE_HIGHLIGHT_SEEN_DEBOUNCE_MS = 1000;
export const FEATURE_HIGHLIGHT_SEEN_DWELL_MS = 500;
export const FEATURE_HIGHLIGHT_ID_ATTRIBUTE = "data-feature-highlight-id";
export const FEATURE_HIGHLIGHTS_POPOVER_LIMIT = 3;
export const FEATURE_HIGHLIGHTS_POPOVER_CLASS =
  "w-80 max-h-[min(36rem,calc(100dvh-4rem))] gap-3 overflow-y-auto rounded-xl";
export const WHATS_NEW_SEARCH_PARAM = "q";
export const WHATS_NEW_HIGHLIGHT_PARAM = "highlight";
export const FEATURE_HIGHLIGHT_TARGET_EMPHASIS_MS = 2000;
export const FEATURE_HIGHLIGHT_CLICK_IGNORED_SELECTOR =
  "a, button, video, input, select, textarea, [role='button']";
export const FEATURE_HIGHLIGHT_OPENABLE_SLIDE_CLASS =
  "-m-1 cursor-pointer rounded-lg p-1 transition-colors hover:bg-foreground/3 motion-reduce:transition-none";
