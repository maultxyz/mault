import {
  BROWSER_SYNC_IMAGE_PROXY_HOSTS,
  SORTER_LINK_DEVICE_PATH,
  parseShortLinkBaseUrls,
} from "@magic-vault/shared";

export function getWebUrl(): string {
  return process.env.WEB_URL ?? "http://localhost:5173";
}

export function getApiUrl(): string | null {
  return process.env.API_URL || null;
}

export function getPublicApiBaseUrl(): string {
  const apiUrl = getApiUrl() ?? `${getWebUrl().replace(/\/+$/, "")}/api`;
  return `${apiUrl.replace(/\/+$/, "")}/public`;
}

export function getSorterLinkUrl(): string | null {
  if (process.env.SORTER_LINK_URL) return process.env.SORTER_LINK_URL;
  const apiUrl = getApiUrl();
  if (!apiUrl) return null;
  return `${apiUrl.replace(/^http/, "ws").replace(/\/$/, "")}${SORTER_LINK_DEVICE_PATH}`;
}

export const BMC_URL = "https://buymeacoffee.com/mault";

export const SCRYFALL_CARD_IMAGE_ROOT = "https://cards.scryfall.io";

export const GRAND_ARCHIVE_API_ROOT = "https://api.gatcg.com";
export const GRAND_ARCHIVE_DEFAULT_URL = `${GRAND_ARCHIVE_API_ROOT}/cards`;
export const GRAND_ARCHIVE_INDEX_URL = "https://index.gatcg.com";
export const GUNDAM_DEFAULT_URL = "https://api.gcgapi.com/v1/cards";
export const NETDECK_API_ROOT = "https://api.netdeck.gg/api";
export const CYBERPUNK_DEFAULT_URL = `${NETDECK_API_ROOT}/cards/cyberpunk`;
export const LORCANA_DEFAULT_URL = "https://api.lorcast.com/v0/cards";
export const LORCANA_DE_API_ROOT = "https://lorcana-de-api.onrender.com/api";
export const LORCANA_DE_DEFAULT_URL = `${LORCANA_DE_API_ROOT}/cards`;
export const ONE_PIECE_DEFAULT_URL = "https://optcgapi.com/api";
export const TCGTRACKING_API_ROOT = "https://openapi.tcgtracking.com/v1";
export const TCGTRACKING_IMAGE_ROOT = "https://cdn.tcgtracking.com/product";
export const POKEMON_DEFAULT_URL = "https://api.tcgdex.net/v2/en/cards";
export const POKEMON_JAPAN_DEFAULT_URL = `${TCGTRACKING_API_ROOT}/85`;
export const FAB_DEFAULT_URL = `${TCGTRACKING_API_ROOT}/62`;
export const TCGPLAYER_PRODUCT_URL_ROOT = "https://www.tcgplayer.com/product";
export const DIGIMON_DEFAULT_URL =`${TCGTRACKING_API_ROOT}/63`;
export const ELESTRALS_DEFAULT_URL = `${TCGTRACKING_API_ROOT}/83`;
export const UNION_ARENA_DEFAULT_URL = `${TCGTRACKING_API_ROOT}/81`;
export const WEISS_SCHWARZ_DEFAULT_URL = `${TCGTRACKING_API_ROOT}/20`;
export const RIFTBOUND_DEFAULT_URL = "https://api.riftcodex.com/cards";
export const SORCERY_DEFAULT_URL = "https://api.sorcerytcg.com/api/cards";
export const SCRYFALL_DEFAULT_URL = "https://api.scryfall.com/cards";
export const SWU_API_ROOT = "https://api.swu-db.com";
export const SWU_DEFAULT_URL = `${SWU_API_ROOT}/cards`;

export const CARDMARKET_CATALOG_URL =
  "https://downloads.s3.cardmarket.com/productCatalog";
export const CARDKINGDOM_PRICELIST_URL =
  "https://api.cardkingdom.com/api/v2/pricelist";
export const CARDKINGDOM_SITE_URL = "https://www.cardkingdom.com/";
export const TCGPLAYER_SITE_URL = "https://www.tcgplayer.com";
export const CARDMARKET_SITE_ORIGIN = "https://www.cardmarket.com";
export const CARDMARKET_SITE_DEFAULT_LANGUAGE = "en";
export const CARDMARKET_SITE_LANGUAGES = ["en", "fr", "de", "es", "it"];
export const YUGIOH_DEFAULT_URL =
  "https://db.ygoprodeck.com/api/v7/cardinfo.php";

export const ALLOWED_IMAGE_HOSTS = new Set([
  ...BROWSER_SYNC_IMAGE_PROXY_HOSTS,
  "cards.scryfall.io",
  "gundam-gcg.com",
  "www.gundam-gcg.com",
  "assets.tcgdex.net",
  "assets.eu-west.tcgdex.net",
  "cdn.swu-db.com",
]);

export const IMAGE_FALLBACK_HOSTS: Readonly<Record<string, string>> = {
  "assets.tcgdex.net": "assets.eu-west.tcgdex.net",
};
export const IMAGE_PROXY_PRIMARY_HOST_TIMEOUT_MS = 8_000;
export const IMAGE_PROXY_FETCH_TIMEOUT_MS = 15_000;
export const IMAGE_PROXY_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
export const IMAGE_PROXY_CACHE_MAX_ENTRIES = 2_000;
export const IMAGE_PROXY_CACHE_MAX_TOTAL_BYTES = 64 * 1024 * 1024;
export const IMAGE_PROXY_CACHE_MAX_ENTRY_BYTES = 2 * 1024 * 1024;

export const IMAGE_PROXY_MAX_BYTES = 15 * 1024 * 1024;
export const IMAGE_PROXY_MAX_REDIRECTS = 3;

export const DEFAULT_SHORTENER_URL = "http://127.0.0.1:3003";

export function getShortenerUrl(): string {
  return (process.env.SHORTENER_URL || DEFAULT_SHORTENER_URL).replace(/\/$/, "");
}

export function getShortLinkBaseUrls(): string[] {
  return parseShortLinkBaseUrls(process.env.SHORT_LINK_BASE_URL);
}

export function getShortLinkBaseUrl(): string | null {
  return getShortLinkBaseUrls()[0] ?? null;
}
