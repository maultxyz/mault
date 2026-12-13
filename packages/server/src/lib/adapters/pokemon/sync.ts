import type { SyncSource, SyncSourceCard } from "../../interfaces/card-search";
import { withRawData } from "../../card-search/with-raw-data";
import { CARD_API_HEADERS } from "../../constants/card-search";
import { POKEMON_DEFAULT_URL } from "../../constants/urls";
import {
  POKEMON_CANONICAL_LANGUAGE_DATA,
  POKEMON_DETAIL_CONCURRENCY,
  POKEMON_DETAIL_LOG_EVERY,
  POKEMON_DIGITAL_ONLY_SERIES_IDS,
  POKEMON_SYNC_PAGE_LIMIT,
} from "../../constants/sync";
import type {
  PokemonCardBrief,
  PokemonCardDetail,
  PokemonPricing,
  PokemonSeries,
} from "../../interfaces/pokemon";
import { fetchDetail } from "./search";

function withPricingProductIdsOnly(pricing: PokemonPricing): PokemonPricing {
  const tcgplayer = pricing.tcgplayer
    ? Object.fromEntries(
        Object.entries(pricing.tcgplayer).flatMap(([subType, variant]) =>
          typeof variant === "object" && variant?.productId != null
            ? [[subType, { productId: variant.productId }]]
            : [],
        ),
      )
    : undefined;
  return {
    tcgplayer,
    cardmarket: pricing.cardmarket ? { idProduct: pricing.cardmarket.idProduct } : undefined,
  };
}

function withoutPokemonVolatileData(data: unknown): unknown {
  const card = data as PokemonCardDetail | null;
  if (!card?.pricing && !card?.variants_detailed) return data;
  return {
    ...card,
    pricing: card.pricing && withPricingProductIdsOnly(card.pricing),
    variants_detailed: card.variants_detailed?.map((variant) =>
      variant.pricing ? { ...variant, pricing: withPricingProductIdsOnly(variant.pricing) } : variant,
    ),
  };
}

function highResUrl(image: string | undefined): string | undefined {
  return image ? `${image}/high.webp` : undefined;
}

function localizedUrl(baseUrl: string, lang?: string): string {
  if (!lang) return baseUrl;
  return baseUrl.replace(/\/v2\/[^/]+\//, `/v2/${lang}/`);
}

function toSyncCard(raw: PokemonCardBrief | PokemonCardDetail): SyncSourceCard {
  const setCode =
    ("set" in raw ? raw.set?.id : undefined) ?? raw.id.split("-")[0] ?? "";
  return withRawData(
    { id: raw.id, name: raw.name, setCode, imageUrl: highResUrl(raw.image) },
    raw,
  );
}

async function fetchDetails(
  briefs: PokemonCardBrief[],
  baseUrl: string,
  addLog: (msg: string) => void,
  signal?: AbortSignal,
): Promise<SyncSourceCard[]> {
  addLog(`Fetching full details for ${briefs.length} cards...`);

  const results: SyncSourceCard[] = new Array(briefs.length);
  let next = 0;
  let done = 0;
  let fellBack = 0;

  async function worker(): Promise<void> {
    while (next < briefs.length && !signal?.aborted) {
      const index = next++;
      const brief = briefs[index];
      const detail =
        (await fetchDetail(brief.id, baseUrl, signal).catch(() => null)) ??
        (await fetchDetail(brief.id, baseUrl, signal).catch(() => null));
      if (!detail) fellBack++;

      results[index] = detail
        ? toSyncCard(detail)
        : { ...toSyncCard(brief), hasPartialData: true };

      done++;
      if (done % POKEMON_DETAIL_LOG_EVERY === 0) {
        addLog(`Fetched details for ${done}/${briefs.length} cards...`);
      }
    }
  }

  await Promise.all(Array.from({ length: POKEMON_DETAIL_CONCURRENCY }, worker));
  if (signal?.aborted) throw new Error("Pokémon detail fetch aborted");

  if (fellBack > 0) {
    addLog(
      `${fellBack} cards' details could not be fetched; stored their brief listing instead.`,
    );
  }
  return results;
}

async function fetchCards(
  baseUrl: string,
  addLog: (msg: string) => void,
  lang?: string,
  signal?: AbortSignal,
): Promise<SyncSourceCard[]> {
  addLog("Fetching Pokémon TCG catalog...");

  const listUrl = localizedUrl(baseUrl, lang);
  const all: PokemonCardBrief[] = [];
  let page = 1;
  for (;;) {
    const url = `${listUrl}?pagination:page=${page}&pagination:itemsPerPage=${POKEMON_SYNC_PAGE_LIMIT}`;
    const res = await fetch(url, { headers: CARD_API_HEADERS, signal });
    if (!res.ok)
      throw new Error(`Pokémon card list fetch failed: ${res.status}`);

    const rows = (await res.json()) as PokemonCardBrief[];
    all.push(...rows);
    addLog(`Fetched ${all.length} cards so far...`);

    if (rows.length < POKEMON_SYNC_PAGE_LIMIT) break;
    page += 1;
  }

  const digitalOnlySetIds = await fetchDigitalOnlySetIds(listUrl, signal);
  const printed = all.filter(
    (brief) => !digitalOnlySetIds.has(briefSetId(brief)),
  );
  if (printed.length < all.length) {
    addLog(
      `Skipped ${all.length - printed.length} digital-only cards (Pokémon TCG Pocket).`,
    );
  }

  return fetchDetails(printed, listUrl, addLog, signal);
}

function briefSetId(brief: PokemonCardBrief): string {
  return brief.id.slice(0, -(brief.localId.length + 1));
}

async function fetchDigitalOnlySetIds(
  listUrl: string,
  signal?: AbortSignal,
): Promise<Set<string>> {
  const setIds = new Set<string>();
  for (const seriesId of POKEMON_DIGITAL_ONLY_SERIES_IDS) {
    const url = listUrl.replace(/\/cards$/, `/series/${seriesId}`);
    const res = await fetch(url, { headers: CARD_API_HEADERS, signal });
    if (res.status === 404) continue;
    if (!res.ok)
      throw new Error(`Pokémon series ${seriesId} fetch failed: ${res.status}`);
    const series = (await res.json()) as PokemonSeries;
    for (const set of series.sets) setIds.add(set.id);
  }
  return setIds;
}

async function fetchOne(id: string, baseUrl: string, lang?: string) {
  const url = `${localizedUrl(baseUrl, lang)}/${id}`;
  const raw = await fetchDetail(id, localizedUrl(baseUrl, lang));
  if (!raw) return { card: null, urls: [url] };
  return { card: toSyncCard(raw), urls: [url] };
}

export const pokemonSyncSource: SyncSource = {
  gameKey: "pokemon",
  label: "Pokémon (TCGdex)",
  withoutVolatileData: withoutPokemonVolatileData,
  canonicalLanguageData: POKEMON_CANONICAL_LANGUAGE_DATA,
  defaultUrl: POKEMON_DEFAULT_URL,
  fetchHeaders: CARD_API_HEADERS,
  languages: [
    "en",
    "fr",
    "es",
    "it",
    "pt",
    "pt-br",
    "pt-pt",
    "de",
    "nl",
    "ru",
    "ja",
    "ko",
    "zh-tw",
    "id",
    "th",
    "zh-cn",
  ],
  fetchCards,
  fetchOne,
};
