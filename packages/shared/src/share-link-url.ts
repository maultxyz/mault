import {
  MONITOR_LINK_ISSUER,
  SHARED_CARD_PATH_PREFIX,
  SHARED_STORAGE_PATH_PREFIX,
  SHARE_LINK_TOKEN_PARAM,
  STORAGE_SHARE_LINK_ISSUER,
  SHORT_LINK_PATH_PREFIX,
  WATCH_DISPLAY_PATH_SEGMENT,
  WATCH_PATH_PREFIX,
} from "./constants/monitor-links.constant";
import { SHOP_CATALOG_PATH_PREFIX } from "./constants/shop-catalogs.constant";
import { jwtIssuer } from "./jwt";
import type {
  BrowsableShareLinkKind,
  ParsedPublicShareLinkUrl,
  ParsedShareLinkUrl,
  ShareableLink,
  ShareableShopCatalog,
  ShareLinkKind,
} from "./interfaces/monitor-links.interface";

const UUID_TEXT = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";

function escapeForPattern(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

const BARE_SHARE_LINK_PATH_PATTERN = new RegExp(`^/(${UUID_TEXT})/?$`);

export function bareShareLinkGuid(pathname: string): string | null {
  return BARE_SHARE_LINK_PATH_PATTERN.exec(pathname)?.[1].toLowerCase() ?? null;
}

export function bareShareLinkPath(guid: string, token: string | null): string {
  return shareLinkPathWithToken(`/${guid}`, token);
}

export function shareLinkKindOfToken(token: string): BrowsableShareLinkKind | null {
  const issuer = jwtIssuer(token);
  if (issuer === MONITOR_LINK_ISSUER) return "collection";
  return issuer === STORAGE_SHARE_LINK_ISSUER ? "storage" : null;
}

function shareLinkKindOfPathPrefix(pathPrefix: string): BrowsableShareLinkKind {
  return pathPrefix === WATCH_PATH_PREFIX ? "collection" : "storage";
}

const SHARE_LINK_URL_PATTERN = new RegExp(
  `^https?://[^/?#\\s]+(${escapeForPattern(WATCH_PATH_PREFIX)}|${escapeForPattern(SHARED_STORAGE_PATH_PREFIX)})?/(${UUID_TEXT})/?\\?([^#\\s]*)`,
);

export function parseShareLinkUrl(text: string): ParsedShareLinkUrl | null {
  const match = SHARE_LINK_URL_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, pathPrefix, guid, query] = match;
  const tokenPair = query
    .split("&")
    .map((pair) => pair.split("="))
    .find(([name]) => name === SHARE_LINK_TOKEN_PARAM);
  const token = tokenPair?.[1] ? decodeURIComponent(tokenPair[1]) : null;
  if (!token) return null;
  const kind = pathPrefix ? shareLinkKindOfPathPrefix(pathPrefix) : shareLinkKindOfToken(token);
  if (!kind) return null;
  return {
    kind,
    guid: guid.toLowerCase(),
    token,
  };
}

const PUBLIC_SHARE_LINK_URL_PATTERN = new RegExp(
  `^https?://[^/?#\\s]+(${escapeForPattern(WATCH_PATH_PREFIX)}|${escapeForPattern(SHARED_STORAGE_PATH_PREFIX)})?/(${UUID_TEXT})(?:/${WATCH_DISPLAY_PATH_SEGMENT})?/?(?:\\?([^#\\s]*))?(?:#\\S*)?$`,
);

export function parsePublicShareLinkUrl(text: string): ParsedPublicShareLinkUrl | null {
  const match = PUBLIC_SHARE_LINK_URL_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, pathPrefix, linkGuid, query = ""] = match;
  if (new URLSearchParams(query).has(SHARE_LINK_TOKEN_PARAM)) return null;
  return {
    kind: pathPrefix ? shareLinkKindOfPathPrefix(pathPrefix) : null,
    linkGuid: linkGuid.toLowerCase(),
  };
}

const SHORT_LINK_URL_PATTERN = new RegExp(
  `^https?://[^/?#\\s]+${escapeForPattern(SHORT_LINK_PATH_PREFIX)}/([0-9A-Za-z]{8,16})/?(?:[?#]\\S*)?$`,
);

export function shareLinkPathWithToken(path: string, token: string | null): string {
  return token ? `${path}?${new URLSearchParams({ [SHARE_LINK_TOKEN_PARAM]: token })}` : path;
}

const SHARE_LINK_PATH_PREFIX_BY_KIND: Record<ShareLinkKind, string> = {
  collection: WATCH_PATH_PREFIX,
  storage: SHARED_STORAGE_PATH_PREFIX,
  card: SHARED_CARD_PATH_PREFIX,
};

export function shareLinkPath(kind: ShareLinkKind, subjectGuid: string, token: string): string {
  const prefix = SHARE_LINK_PATH_PREFIX_BY_KIND[kind];
  return shareLinkPathWithToken(`${prefix}/${subjectGuid}`, token);
}

export function shopCatalogPath(catalogGuid: string, token: string | null): string {
  return shareLinkPathWithToken(`${SHOP_CATALOG_PATH_PREFIX}/${catalogGuid}`, token);
}

function withoutTrailingSlash(origin: string): string {
  return origin.replace(/\/$/, "");
}

export function publicShareLinkPath(kind: ShareLinkKind, linkGuid: string): string {
  return `${SHARE_LINK_PATH_PREFIX_BY_KIND[kind]}/${linkGuid}`;
}

function publicLinkGuidOf(link: ShareableLink): string | null {
  return link.isPublic && link.guid ? link.guid : null;
}

export function buildShareLinkUrl(appOrigin: string, link: ShareableLink): string {
  if (link.shortUrl) return link.shortUrl;
  const publicLinkGuid = publicLinkGuidOf(link);
  const path = publicLinkGuid
    ? publicShareLinkPath(link.kind, publicLinkGuid)
    : shareLinkPath(link.kind, link.subjectGuid, link.token);
  return `${withoutTrailingSlash(appOrigin)}${path}`;
}

export function watchDisplayPath(collectionGuid: string, token: string): string {
  return shareLinkPathWithToken(
    `${WATCH_PATH_PREFIX}/${collectionGuid}/${WATCH_DISPLAY_PATH_SEGMENT}`,
    token,
  );
}

export function buildShareLinkDisplayUrl(appOrigin: string, link: ShareableLink): string | null {
  if (link.kind !== "collection") return null;
  const publicLinkGuid = publicLinkGuidOf(link);
  const path = publicLinkGuid
    ? `${publicShareLinkPath("collection", publicLinkGuid)}/${WATCH_DISPLAY_PATH_SEGMENT}`
    : watchDisplayPath(link.subjectGuid, link.token);
  return `${withoutTrailingSlash(appOrigin)}${path}`;
}

export function buildShopCatalogLinkUrl(
  appOrigin: string,
  catalog: ShareableShopCatalog,
): string | null {
  if (!catalog.isPublic && !catalog.linkToken) return null;
  if (catalog.shortUrl) return catalog.shortUrl;
  const token = catalog.isPublic ? null : catalog.linkToken;
  return `${withoutTrailingSlash(appOrigin)}${shopCatalogPath(catalog.guid, token)}`;
}

export function buildShortenerUrl(shortLinkBaseUrl: string, shortCode: string): string {
  return `${shortLinkBaseUrl.replace(/\/$/, "")}/${shortCode}`;
}

function shortenerUrlPattern(shortLinkBaseUrl: string): RegExp {
  return new RegExp(
    `^${escapeForPattern(shortLinkBaseUrl.replace(/\/$/, ""))}/([0-9A-Za-z]{8,16})/?(?:[?#]\\S*)?$`,
    "i",
  );
}

export function parseShortLinkUrl(
  text: string,
  shortLinkBaseUrls: readonly string[] = [],
): string | null {
  const trimmed = text.trim();
  const appPathCode = SHORT_LINK_URL_PATTERN.exec(trimmed)?.[1];
  if (appPathCode) return appPathCode;
  for (const shortLinkBaseUrl of shortLinkBaseUrls) {
    const shortCode = shortenerUrlPattern(shortLinkBaseUrl).exec(trimmed)?.[1];
    if (shortCode) return shortCode;
  }
  return null;
}
