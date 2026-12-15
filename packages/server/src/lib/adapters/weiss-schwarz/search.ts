import { sql } from "drizzle-orm";
import type { PlayingCard } from "@magic-vault/shared";
import {
  WEISS_SCHWARZ_COLLECTOR_NUMBER_RARITY_SUFFIX_PATTERN,
  WEISS_SCHWARZ_COLLECTOR_NUMBER_SEPARATOR_PATTERN,
  WEISS_SCHWARZ_EXT_KEYS,
  WEISS_SCHWARZ_PRODUCT_VARIANT_TAG_PATTERN,
  WEISS_SCHWARZ_RARE_PRINTING_NAME_PATTERN,
  WEISS_SCHWARZ_RARITY_NAMES,
  WEISS_SCHWARZ_SET_ABBREVIATION_TRAILING_SLASH_PATTERN,
  WEISS_SCHWARZ_SET_BEFORE_CARD_NUMBER_PATTERN,
  WEISS_SCHWARZ_SET_WITHOUT_DASH_PATTERN,
  WEISS_SCHWARZ_TCGPLAYER_CATEGORY_ID,
  WEISS_SCHWARZ_TEXT_LINE_BREAK_PATTERN,
} from "../../constants/card-search";
import { TCGTRACKING_PRODUCT_ID_SQL } from "../../constants/tcgtracking";
import { WEISS_SCHWARZ_DEFAULT_URL } from "../../constants/urls";
import type { CardSearchAdapter } from "../../interfaces/card-search";
import type { TcgtrackingCatalogEntry } from "../../interfaces/tcgtracking";
import { tcgtrackingCardImage } from "../../tcgtracking/catalog";
import { extText, htmlToPlainText } from "../../tcgtracking/fallback";

export function weissSchwarzCardName(entry: TcgtrackingCatalogEntry): string {
  return entry.product.name
    .replace(WEISS_SCHWARZ_PRODUCT_VARIANT_TAG_PATTERN, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function weissSchwarzCollectorNumber(
  entry: TcgtrackingCatalogEntry,
): string {
  const number = (entry.product.number ?? "")
    .trim()
    .replace(WEISS_SCHWARZ_COLLECTOR_NUMBER_RARITY_SUFFIX_PATTERN, "")
    .replace(/\/{2,}/g, "/");
  return WEISS_SCHWARZ_COLLECTOR_NUMBER_SEPARATOR_PATTERN.test(number)
    ? number
    : "";
}

export function weissSchwarzSetCode(entry: TcgtrackingCatalogEntry): string {
  const collectorNumber = weissSchwarzCollectorNumber(entry);
  const printedSet =
    WEISS_SCHWARZ_SET_BEFORE_CARD_NUMBER_PATTERN.exec(collectorNumber)?.[1] ??
    WEISS_SCHWARZ_SET_WITHOUT_DASH_PATTERN.exec(collectorNumber)?.[1];
  if (printedSet) return printedSet;
  const abbreviation = entry.set.abbreviation
    ?.trim()
    .replace(WEISS_SCHWARZ_SET_ABBREVIATION_TRAILING_SLASH_PATTERN, "");
  return abbreviation || String(entry.set.id);
}

export function weissSchwarzRarity(rarity: string | null | undefined): string {
  if (!rarity) return "";
  return WEISS_SCHWARZ_RARITY_NAMES[rarity] ?? rarity;
}

function weissSchwarzTraits(ext: Record<string, unknown>): string | undefined {
  const combined = extText(ext, WEISS_SCHWARZ_EXT_KEYS.traits);
  if (combined) return combined;
  const traits = [
    extText(ext, WEISS_SCHWARZ_EXT_KEYS.firstTrait),
    extText(ext, WEISS_SCHWARZ_EXT_KEYS.secondTrait),
  ].filter((trait): trait is string => !!trait);
  return traits.length ? traits.join(" / ") : undefined;
}

function numberOrUndefined(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function normalizeWeissSchwarzCard(
  entry: TcgtrackingCatalogEntry,
  id: string,
  lang: string,
): PlayingCard {
  const ext = entry.product.ext_data ?? {};
  const typeLine = [
    extText(ext, WEISS_SCHWARZ_EXT_KEYS.cardType),
    weissSchwarzTraits(ext),
  ]
    .filter((part): part is string => !!part)
    .join(" | ");
  const color = extText(ext, WEISS_SCHWARZ_EXT_KEYS.color);
  return {
    id,
    name: weissSchwarzCardName(entry),
    image: tcgtrackingCardImage(entry.product.id),
    set: weissSchwarzSetCode(entry),
    setName: entry.set.name,
    collectorNumber: weissSchwarzCollectorNumber(entry),
    rarity: weissSchwarzRarity(entry.product.rarity),
    typeLine,
    text: htmlToPlainText(extText(ext, WEISS_SCHWARZ_EXT_KEYS.text))?.replace(
      WEISS_SCHWARZ_TEXT_LINE_BREAK_PATTERN,
      "\n",
    ),
    power: extText(ext, WEISS_SCHWARZ_EXT_KEYS.power),
    colorIdentity: color ? [color] : [],
    cmc: numberOrUndefined(extText(ext, WEISS_SCHWARZ_EXT_KEYS.level)),
    price: null,
    priceFoil: null,
    tcgplayerId: String(entry.product.id),
    lang,
    raw: entry,
  };
}

function rawEntry(card: PlayingCard): TcgtrackingCatalogEntry {
  return card.raw as TcgtrackingCatalogEntry;
}

export const weissSchwarzAdapter: CardSearchAdapter = {
  defaultUrl: WEISS_SCHWARZ_DEFAULT_URL,
  normalizeStored: (raw, id, lang) =>
    normalizeWeissSchwarzCard(raw as TcgtrackingCatalogEntry, id, lang),
  rarePrintingSql: sql`((data->'product'->>'name') ~ ${WEISS_SCHWARZ_RARE_PRINTING_NAME_PATTERN})`,
  releasedAtSql: sql`data->'set'->>'published_on'`,
  releaseSequenceSql: sql`CASE WHEN jsonb_typeof(data->'product'->'id') = 'number' THEN (data->'product'->>'id')::bigint END`,
  tcgplayer: {
    categoryId: WEISS_SCHWARZ_TCGPLAYER_CATEGORY_ID,
    productIdFromRaw: (card) => rawEntry(card).product.id,
    productIdSql: TCGTRACKING_PRODUCT_ID_SQL,
    subTypes: () => ({
      price: ["Normal", "Foil"],
      priceFoil: ["Foil"],
    }),
  },
};
