import type { PlayingCard } from "@magic-vault/shared";
import type {
  CardSearchAdapter,
  PrintedCollectorLine,
} from "../../interfaces/card-search";
import {
  SCRYFALL_FACE_KEYS_UNUSED_BY_PRICING,
  SCRYFALL_FOIL_TYPES_BY_FINISH,
  SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE,
  SCRYFALL_FOIL_TYPES_BY_TCGPLAYER_VARIANT,
  MTG_CARDMARKET_GAME_ID,
  SCRYFALL_KEYS_UNUSED_BY_PRICING,
  SCRYFALL_LIST_COLLECTOR_NUMBER_PATTERN,
  SCRYFALL_LIST_SET_CODES,
  SCRYFALL_TCGPLAYER_FOIL_SUBTYPES,
  SCRYFALL_TCGPLAYER_NON_FOIL_SUBTYPES,
} from "../../constants/card-search";
import { sql, type SQL } from "drizzle-orm";
import { SCRYFALL_DEFAULT_URL } from "../../constants/urls";
import { scryfallFoilPrintingVariants } from "./foil-printings";
import {
  scryfallFinishProducts,
  scryfallMainFoilTypes,
  scryfallMainProductHasFoilType,
} from "./tcgplayer-products";
import { scryfallPrintingMarkGroups } from "../../printing-marks/groups";
import type {
  ScryfallApiCard,
} from "../../interfaces/scryfall";
import { scryfallTokenBacks } from "./token-pairings";

export function scryfallPrintedCollectorLine(
  setCode: string,
  collectorNumber: string | null,
): PrintedCollectorLine | null {
  if (!SCRYFALL_LIST_SET_CODES.includes(setCode.toLowerCase())) return null;
  const original = collectorNumber?.match(SCRYFALL_LIST_COLLECTOR_NUMBER_PATTERN);
  return original
    ? { setCode: original[1], collectorNumber: original[2] }
    : null;
}

function withPrintedFields(raw: ScryfallApiCard): ScryfallApiCard {
  const face = raw.card_faces?.[0];
  return {
    ...raw,
    name: raw.printed_name ?? face?.printed_name ?? face?.name ?? raw.name,
    type_line: raw.printed_type_line ?? raw.type_line,
    oracle_text:
      raw.printed_text ??
      face?.printed_text ??
      raw.oracle_text ??
      face?.oracle_text,
  };
}

function foilOnlyFoilTypeOf(raw: ScryfallApiCard): string | undefined {
  const finishes = raw.finishes ?? [];
  if (finishes.length !== 1) return undefined;
  if (finishes[0] !== "foil") return SCRYFALL_FOIL_TYPES_BY_FINISH[finishes[0]];
  const treatment = raw.promo_types?.find(
    (promoType) => SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE[promoType] !== undefined,
  );
  return treatment
    ? SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE[treatment]
    : SCRYFALL_FOIL_TYPES_BY_FINISH.foil;
}

function textArraySql(values: string[]): SQL {
  return sql`ARRAY[${sql.join(values.map((value) => sql`${value}`), sql`, `)}]::text[]`;
}

const KEYS_UNUSED_BY_PRICING_SQL = textArraySql(SCRYFALL_KEYS_UNUSED_BY_PRICING);
const FACE_KEYS_UNUSED_BY_PRICING_SQL = textArraySql(SCRYFALL_FACE_KEYS_UNUSED_BY_PRICING);

function normalizeScryfallCard(rawInput: ScryfallApiCard): PlayingCard {
  const raw = withPrintedFields(rawInput);
  const face = raw.card_faces?.[0];
  const imageUris = raw.image_uris ?? face?.image_uris;
  const backFaceImageUris = raw.image_uris
    ? undefined
    : raw.card_faces?.[1]?.image_uris;
  const tokenBacks = scryfallTokenBacks(raw);

  return {
    id: raw.id,
    name: raw.name,
    image: imageUris
      ? { small: imageUris.small, normal: imageUris.normal }
      : null,
    backImage: backFaceImageUris
      ? { small: backFaceImageUris.small, normal: backFaceImageUris.normal }
      : null,
    set: raw.set,
    setName: raw.set_name,
    collectorNumber: raw.collector_number,
    rarity: raw.rarity,
    typeLine: raw.type_line,
    text: raw.oracle_text,
    manaCost: raw.mana_cost ?? face?.mana_cost,
    power: raw.power ?? face?.power,
    toughness: raw.toughness ?? face?.toughness,
    colorIdentity: raw.color_identity,
    artist: raw.artist ?? face?.artist,
    price: null,
    priceFoil: null,
    sourceUrl: raw.scryfall_uri,
    tcgplayerId:
      raw.tcgplayer_id != null ? String(raw.tcgplayer_id) : undefined,
    cmc: raw.cmc,
    foilOnlyFoilType: foilOnlyFoilTypeOf(raw),
    tokenBacks: tokenBacks.length > 0 ? tokenBacks : undefined,
    raw,
  };
}

export const scryfallAdapter: CardSearchAdapter = {
  defaultUrl: SCRYFALL_DEFAULT_URL,
  normalizeStored: (raw) => normalizeScryfallCard(raw as ScryfallApiCard),
  priceRefreshDataSql: sql`CASE WHEN jsonb_typeof(data->'card_faces') = 'array'
    THEN jsonb_set(data - ${KEYS_UNUSED_BY_PRICING_SQL}, '{card_faces}', (
      SELECT jsonb_agg(face - ${FACE_KEYS_UNUSED_BY_PRICING_SQL} ORDER BY position)
      FROM jsonb_array_elements(data->'card_faces') WITH ORDINALITY AS faces(face, position)
    ))
    ELSE data - ${KEYS_UNUSED_BY_PRICING_SQL} END`,
  rarePrintingSql: sql`((data->>'promo') = 'true' OR lower(set_code) IN (${sql.join(
    SCRYFALL_LIST_SET_CODES.map((code) => sql`${code}`),
    sql`, `,
  )}))`,
  excludedFromMatchingSql: sql`(data->>'digital') = 'true'`,
  releasedAtSql: sql`data->>'released_at'`,
  printingMarkGroups: scryfallPrintingMarkGroups,
  confirmsPrintingOnlyFromCollectorLine: true,
  printedCollectorLine: scryfallPrintedCollectorLine,
  foilPrintingVariants: scryfallFoilPrintingVariants,
  sourceListsNonFoilPrinting: (card) =>
    (card.raw as ScryfallApiCard | undefined)?.finishes?.includes("nonfoil") ?? false,
  sourceListsOnlyNonFoilPrinting: (card) => {
    const finishes = (card.raw as ScryfallApiCard | undefined)?.finishes;
    return !!finishes && finishes.length > 0 && finishes.every((finish) => finish === "nonfoil");
  },
  tcgplayer: {
    categoryId: 1,
    foilTypeOfVariant: (variant) =>
      SCRYFALL_FOIL_TYPES_BY_TCGPLAYER_VARIANT[variant] ?? variant,
    subTypes: () => ({ price: SCRYFALL_TCGPLAYER_NON_FOIL_SUBTYPES, priceFoil: SCRYFALL_TCGPLAYER_FOIL_SUBTYPES }),
    finishProducts: scryfallFinishProducts,
    mainFoilTypes: scryfallMainFoilTypes,
    mainProductHasFoilType: scryfallMainProductHasFoilType,
    productIdFromRaw: (card) => (card.raw as ScryfallApiCard).tcgplayer_id,
    productIdSql: sql`(data->>'tcgplayer_id')`,
    tokenPairingsSql: sql`(data->'tcgtrackingTokenPairings')`,
    separateProductIdsSql: sql`(jsonb_path_query_array(data, '$.tcgplayer_etched_id') || jsonb_path_query_array(data, '$.tcgtrackingFinishProducts[*].productId') || jsonb_path_query_array(data, '$.tcgtrackingTokenPairings[*].productId'))`,
    stampProducts: (card) =>
      (card.tokenBacks ?? []).flatMap(({ name, tcgplayerProductId }) => [
        {
          stamp: name,
          isFoil: false,
          productId: tcgplayerProductId,
          subTypes: SCRYFALL_TCGPLAYER_NON_FOIL_SUBTYPES,
        },
        {
          stamp: name,
          isFoil: true,
          productId: tcgplayerProductId,
          subTypes: SCRYFALL_TCGPLAYER_FOIL_SUBTYPES,
        },
      ]),
  },
  cardmarket: {
    gameId: MTG_CARDMARKET_GAME_ID,
    siteGamePath: "Magic",
    productIdFromRaw: (card) => {
      const raw = card.raw as ScryfallApiCard;
      return raw.cardmarket_id ?? raw.englishPrintingCardmarketId;
    },
    productIdSql: sql`coalesce(data->>'cardmarket_id', data->>'englishPrintingCardmarketId')`,
  },
  cardkingdom: {
    scryfallIdFromRaw: (card) => (card.raw as ScryfallApiCard | undefined)?.id,
  },
  manapool: {
    scryfallIdFromRaw: (card) => (card.raw as ScryfallApiCard | undefined)?.id,
  },
};
