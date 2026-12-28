import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import { createGunzip } from "node:zlib";
import type { SyncSource, SyncSourceCard } from "../../interfaces/card-search";
import { CARD_API_HEADERS, MTG_CARDMARKET_GAME_ID } from "../../constants/card-search";
import { SCRYFALL_VOLATILE_DATA_KEYS } from "../../constants/sync";
import { SCRYFALL_DEFAULT_URL } from "../../constants/urls";
import type { CardmarketCardLink } from "../../interfaces/cardmarket-links";
import type { ScryfallBulkCard } from "../../interfaces/scryfall";
import { downloadCardmarketProductsWithRetries } from "../../cardmarket-catalog";
import { correctedCardmarketIds as correctedCardmarketIdsOf } from "../../cardmarket-links";
import { loadScryfallSymbolSetIndex, withScryfallSymbolSet } from "./scryfall-sets";
import { loadScryfallLandCycleIndex, withScryfallLandCycles } from "./scryfall-tags";

function cardImageUrl(
  raw: Pick<ScryfallBulkCard, "image_uris" | "card_faces">,
) {
  const uris = raw.image_uris ?? raw.card_faces?.[0]?.image_uris;
  return uris?.png ?? uris?.large;
}

function printingMarkImageUrl(
  raw: Pick<ScryfallBulkCard, "image_uris" | "card_faces">,
) {
  const uris = raw.image_uris ?? raw.card_faces?.[0]?.image_uris;
  return uris?.large ?? uris?.png;
}

function cardBackImageUrl(
  raw: Pick<ScryfallBulkCard, "image_uris" | "card_faces">,
) {
  if (raw.image_uris) return undefined;
  const uris = raw.card_faces?.[1]?.image_uris;
  return uris?.png ?? uris?.large;
}

const PRINTED_LANGUAGE_FIELDS = ["printed_name", "printed_type_line", "printed_text"] as const;

function withoutPrintedLanguageFields(record: Record<string, unknown>): Record<string, unknown> {
  const result = { ...record };
  for (const field of PRINTED_LANGUAGE_FIELDS) delete result[field];
  return result;
}

function englishCatalogDataOf(line: string): string {
  const raw = JSON.parse(line) as Record<string, unknown>;
  const faces = Array.isArray(raw.card_faces)
    ? (raw.card_faces as Record<string, unknown>[]).map(withoutPrintedLanguageFields)
    : undefined;
  return JSON.stringify({
    ...withoutPrintedLanguageFields(raw),
    ...(faces ? { card_faces: faces } : {}),
  });
}

function isForeignOnlyPrintingInEnglishCatalog(
  raw: Pick<ScryfallBulkCard, "lang">,
  lang: string | undefined,
): boolean {
  return lang === "en" && raw.lang !== "en";
}

function toSyncSourceCard(raw: ScryfallBulkCard, data: string): SyncSourceCard {
  return {
    id: raw.id,
    name: raw.printed_name ?? raw.name,
    setCode: raw.set,
    imageUrl: cardImageUrl(raw),
    printingMarkImageUrl: printingMarkImageUrl(raw),
    backImageUrl: cardBackImageUrl(raw),
    data,
  };
}

function apiRoot(baseUrl: string): string {
  try {
    return new URL(baseUrl).origin;
  } catch {
    return new URL(SCRYFALL_DEFAULT_URL).origin;
  }
}

async function downloadBulkData(
  baseUrl: string,
  addLog: (msg: string) => void,
  bulkType: string,
  lang: string | undefined,
  signal?: AbortSignal,
): Promise<SyncSourceCard[]> {
  addLog("Fetching Scryfall bulk data catalog...");

  const catalogRes = await fetch(`${apiRoot(baseUrl)}/bulk-data`, {
    headers: CARD_API_HEADERS,
    signal,
  });
  if (!catalogRes.ok) {
    throw new Error(`Scryfall catalog fetch failed: ${catalogRes.status}`);
  }
  const catalog = (await catalogRes.json()) as {
    data: { type: string; jsonl_download_uri: string }[];
  };

  const entry = catalog.data.find((e) => e.type === bulkType);
  if (!entry) throw new Error(`Could not find ${bulkType} bulk data entry`);

  const landCycleIndex = await loadScryfallLandCycleIndex(apiRoot(baseUrl), addLog, signal);
  const symbolSetIndex = await loadScryfallSymbolSetIndex(apiRoot(baseUrl), addLog, signal);
  const catalogDataOf = (raw: ScryfallBulkCard, data: string) =>
    withScryfallSymbolSet(raw, withScryfallLandCycles(raw, data, landCycleIndex), symbolSetIndex);

  addLog("Downloading Cardmarket's product list...");
  const cardmarketProducts = await downloadCardmarketProductsWithRetries(
    MTG_CARDMARKET_GAME_ID,
    signal,
  );

  addLog(`Downloading bulk "${bulkType}" data...`);

  const bulkRes = await fetch(entry.jsonl_download_uri, {
    headers: CARD_API_HEADERS,
    signal,
  });
  if (!bulkRes.ok || !bulkRes.body)
    throw new Error(`Bulk data download failed: ${bulkRes.status}`);

  const cards: SyncSourceCard[] = [];
  let seen = 0;
  const lines = createInterface({
    input: Readable.fromWeb(
      bulkRes.body as NodeWebReadableStream<Uint8Array>,
    ).pipe(createGunzip()),
    crlfDelay: Infinity,
  });

  const borrowsEnglishCardmarketIds = !!lang && lang !== "en";
  const englishCardmarketIdByPrinting = new Map<string, number>();
  const cardmarketLinks: CardmarketCardLink[] = [];
  let foreignOnlyPrintingCount = 0;
  for await (const line of lines) {
    if (!line) continue;
    seen++;
    const raw = JSON.parse(line) as ScryfallBulkCard;
    if (raw.cardmarket_id) {
      cardmarketLinks.push({
        key: printingKeyOf(raw),
        name: raw.name,
        set: raw.set,
        cardmarketId: raw.cardmarket_id,
      });
    }
    if (borrowsEnglishCardmarketIds && raw.lang === "en" && raw.cardmarket_id) {
      englishCardmarketIdByPrinting.set(printingKeyOf(raw), raw.cardmarket_id);
    }
    if (isForeignOnlyPrintingInEnglishCatalog(raw, lang)) {
      cards.push(
        toSyncSourceCard(
          { ...raw, printed_name: undefined },
          catalogDataOf(raw, englishCatalogDataOf(line)),
        ),
      );
      foreignOnlyPrintingCount++;
      continue;
    }
    if (lang && raw.lang !== lang) continue;
    cards.push(toSyncSourceCard(raw, catalogDataOf(raw, line)));
  }

  addLog(`Scanned ${seen} cards, kept ${cards.length}.`);
  if (foreignOnlyPrintingCount > 0) {
    addLog(`Kept ${foreignOnlyPrintingCount} printings only printed in another language.`);
  }
  const correctedCardmarketIds = correctedCardmarketIdsOf(cardmarketLinks, cardmarketProducts);
  const corrected = correctCardmarketIds(cards, correctedCardmarketIds);
  addLog(`Corrected the Cardmarket product of ${corrected} cards.`);
  if (borrowsEnglishCardmarketIds) {
    for (const [printingKey, cardmarketId] of correctedCardmarketIds) {
      if (cardmarketId === null) englishCardmarketIdByPrinting.delete(printingKey);
      else englishCardmarketIdByPrinting.set(printingKey, cardmarketId);
    }
    const stamped = stampEnglishPrintingCardmarketIds(
      cards,
      englishCardmarketIdByPrinting,
    );
    addLog(`Borrowed the English printing's Cardmarket product for ${stamped} cards.`);
  }

  return cards;
}

function printingKeyOf(raw: Pick<ScryfallBulkCard, "set" | "collector_number">): string {
  return `${raw.set}|${raw.collector_number ?? ""}`;
}

function correctCardmarketIds(
  cards: SyncSourceCard[],
  correctedCardmarketIds: ReadonlyMap<string, number | null>,
): number {
  if (correctedCardmarketIds.size === 0) return 0;
  const correctedSets = new Set(
    [...correctedCardmarketIds.keys()].map((printingKey) => printingKey.split("|")[0]),
  );
  let corrected = 0;
  for (const card of cards) {
    if (!card.setCode || !correctedSets.has(card.setCode)) continue;
    const raw = JSON.parse(card.data) as ScryfallBulkCard;
    const cardmarketId = correctedCardmarketIds.get(printingKeyOf(raw));
    if (!raw.cardmarket_id || cardmarketId === undefined) continue;
    card.data = JSON.stringify({ ...raw, cardmarket_id: cardmarketId ?? undefined });
    corrected++;
  }
  return corrected;
}

function withEnglishPrintingCardmarketId(
  raw: ScryfallBulkCard,
  data: string,
  englishPrintingCardmarketId: number | undefined,
): string {
  if (raw.cardmarket_id || !englishPrintingCardmarketId) return data;
  return JSON.stringify({ ...raw, englishPrintingCardmarketId });
}

function stampEnglishPrintingCardmarketIds(
  cards: SyncSourceCard[],
  englishCardmarketIdByPrinting: Map<string, number>,
): number {
  let stamped = 0;
  for (const card of cards) {
    const raw = JSON.parse(card.data) as ScryfallBulkCard;
    const data = withEnglishPrintingCardmarketId(
      raw,
      card.data,
      englishCardmarketIdByPrinting.get(printingKeyOf(raw)),
    );
    if (data === card.data) continue;
    card.data = data;
    stamped++;
  }
  return stamped;
}

async function englishPrintingCardmarketIdOf(
  baseUrl: string,
  raw: ScryfallBulkCard,
): Promise<number | undefined> {
  if (raw.lang === "en" || raw.cardmarket_id || !raw.collector_number) {
    return undefined;
  }
  const url = `${apiRoot(baseUrl)}/cards/${encodeURIComponent(raw.set)}/${encodeURIComponent(raw.collector_number)}`;
  const res = await fetch(url, { headers: CARD_API_HEADERS });
  if (!res.ok) return undefined;
  const english = (await res.json()) as ScryfallBulkCard;
  return english.cardmarket_id;
}

async function fetchCards(
  baseUrl: string,
  addLog: (msg: string) => void,
  lang: string = "en",
  signal?: AbortSignal,
): Promise<SyncSourceCard[]> {
  return lang === "en"
    ? downloadBulkData(baseUrl, addLog, "default_cards", "en", signal)
    : downloadBulkData(baseUrl, addLog, "all_cards", lang, signal);
}

async function fetchOne(id: string, baseUrl: string, lang?: string) {
  const url = `${baseUrl}/${id}`;
  const res = await fetch(url, { headers: CARD_API_HEADERS });
  if (!res.ok) return { card: null, urls: [`${url} [HTTP ${res.status}]`] };
  const responseText = await res.text();
  const raw = JSON.parse(responseText) as ScryfallBulkCard;
  const catalogData = isForeignOnlyPrintingInEnglishCatalog(raw, lang)
    ? englishCatalogDataOf(responseText)
    : withEnglishPrintingCardmarketId(
        raw,
        responseText,
        await englishPrintingCardmarketIdOf(baseUrl, raw),
      );
  const data = withScryfallSymbolSet(
    raw,
    withScryfallLandCycles(
      raw,
      catalogData,
      await loadScryfallLandCycleIndex(apiRoot(baseUrl)),
    ),
    await loadScryfallSymbolSetIndex(apiRoot(baseUrl)),
  );
  return {
    card: {
      name: raw.name,
      setCode: raw.set,
      imageUrl: cardImageUrl(raw),
      printingMarkImageUrl: printingMarkImageUrl(raw),
      backImageUrl: cardBackImageUrl(raw),
      data,
    },
    urls: [url],
  };
}

export const scryfallSyncSource: SyncSource = {
  gameKey: "mtg",
  label: "Magic: The Gathering (Scryfall)",
  defaultUrl: SCRYFALL_DEFAULT_URL,
  fetchHeaders: CARD_API_HEADERS,
  languages: [
    "en",
    "es",
    "fr",
    "de",
    "it",
    "pt",
    "ja",
    "ko",
    "ru",
    "zhs",
    "zht",
  ],
  volatileDataKeys: SCRYFALL_VOLATILE_DATA_KEYS,
  fetchCards,
  fetchOne,
};
