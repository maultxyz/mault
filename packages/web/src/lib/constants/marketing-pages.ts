import type { MarketingPageDefinition } from "../interfaces/seo";

export const MARKETING_PAGE_PATHS = {
  home: "/",
  features: "/features",
  build: "/build",
  pricing: "/pricing",
  selfHost: "/self-host",
  discordBot: "/discord-bot",
  chromeExtension: "/chrome-extension",
  mobileApp: "/mobile-app",
  download: "/download",
  privacy: "/privacy",
  terms: "/terms",
} as const;

export const MARKETING_PAGES = [
  {
    path: MARKETING_PAGE_PATHS.home,
    namespace: "landing",
    metaPath: ["meta"],
    openGraphImageKey: "home",
    structuredDataKind: "softwareApplication",
  },
  {
    path: MARKETING_PAGE_PATHS.features,
    namespace: "features",
    metaPath: ["meta"],
    openGraphImageKey: "features",
    structuredDataKind: "techArticle",
  },
  {
    path: MARKETING_PAGE_PATHS.build,
    namespace: "build",
    metaPath: ["meta"],
    openGraphImageKey: "build",
    structuredDataKind: "howTo",
  },
  {
    path: MARKETING_PAGE_PATHS.pricing,
    namespace: "pricing",
    metaPath: ["meta"],
    openGraphImageKey: "pricing",
    structuredDataKind: "webPage",
  },
  {
    path: MARKETING_PAGE_PATHS.selfHost,
    namespace: "selfhost",
    metaPath: ["meta"],
    openGraphImageKey: "selfHost",
    structuredDataKind: "techArticle",
  },
  {
    path: MARKETING_PAGE_PATHS.discordBot,
    namespace: "discord-bot",
    metaPath: ["meta"],
    openGraphImageKey: "discordBot",
    structuredDataKind: "webPage",
  },
  {
    path: MARKETING_PAGE_PATHS.chromeExtension,
    namespace: "chrome-extension",
    metaPath: ["meta"],
    openGraphImageKey: "chromeExtension",
    structuredDataKind: "webPage",
  },
  {
    path: MARKETING_PAGE_PATHS.mobileApp,
    namespace: "mobile-app",
    metaPath: ["meta"],
    openGraphImageKey: "mobileApp",
    structuredDataKind: "mobileApplication",
  },
  {
    path: MARKETING_PAGE_PATHS.download,
    namespace: "download",
    metaPath: ["meta"],
    openGraphImageKey: "download",
    structuredDataKind: "softwareDownload",
  },
  {
    path: MARKETING_PAGE_PATHS.privacy,
    namespace: "legal",
    metaPath: ["meta", "privacy"],
    openGraphImageKey: "privacy",
    structuredDataKind: "webPage",
  },
  {
    path: MARKETING_PAGE_PATHS.terms,
    namespace: "legal",
    metaPath: ["meta", "terms"],
    openGraphImageKey: "terms",
    structuredDataKind: "webPage",
  },
] as const satisfies readonly MarketingPageDefinition[];

export const MARKETING_CONTAINER_CLASS = "mx-auto w-full max-w-7xl px-4 md:px-8";

export const MARKETING_HERO_TITLE_CLASS =
  "font-heading text-3xl leading-[1.15] font-semibold tracking-tight text-balance md:text-5xl";

export const MARKETING_SECTION_TITLE_CLASS =
  "font-heading bg-linear-to-r from-foreground from-45% to-foreground/60 bg-clip-text pb-1 text-2xl leading-[1.25] font-semibold tracking-tight text-balance text-transparent md:text-4xl md:leading-[1.25] forced-colors:text-[CanvasText]";

export const MARKETING_PANEL_TITLE_CLASS =
  "font-heading text-xl leading-tight font-semibold tracking-tight text-balance";

export const MARKETING_ITEM_TITLE_CLASS =
  "font-heading text-lg leading-snug font-semibold tracking-tight text-balance";

export const MARKETING_SECTION_SPACING_CLASS = "py-14 md:py-20";

export const MARKETING_WIDE_PANEL_CLASS = "mx-2 overflow-hidden rounded-[2rem] md:mx-4";

export const MARKETING_INLINE_CODE_CLASS =
  "rounded-sm bg-foreground/6 px-1 py-0.5 font-mono text-sm text-foreground";
