import { sql } from "drizzle-orm";
import type { PlayingCard } from "@magic-vault/shared";
import { fetchCardApi } from "../../card-search/fetch";
import type { CardSearchAdapter } from "../../interfaces/card-search";
import {
  CARD_API_HEADERS,
  GRAND_ARCHIVE_BACK_ORIENTATION,
  GRAND_ARCHIVE_PROMO_RARITIES,
  GRAND_ARCHIVE_RARITY_NAMES,
} from "../../constants/card-search";
import {
  GRAND_ARCHIVE_API_ROOT,
  GRAND_ARCHIVE_DEFAULT_URL,
  GRAND_ARCHIVE_INDEX_URL,
} from "../../constants/urls";
import type {
  GrandArchiveCard,
  GrandArchiveEdition,
  GrandArchiveSearchResponse,
} from "../../interfaces/grand-archive";

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(
      /(^|[\s-])(\p{L})/gu,
      (_, sep: string, ch: string) => sep + ch.toUpperCase(),
    );
}

function matchName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();
}

function withoutEditions(
  card: GrandArchiveCard,
): Omit<GrandArchiveCard, "editions"> {
  const copy: Partial<GrandArchiveCard> = { ...card };
  delete copy.editions;
  return copy as Omit<GrandArchiveCard, "editions">;
}

export function grandArchiveSearchUrl(
  baseUrl: string,
  params: Record<string, string | number>,
): string {
  const query = new URLSearchParams(
    Object.entries(params).map(([key, value]) => [key, String(value)]),
  );
  return `${baseUrl}/search?${query}`;
}

function imageUrlOf(imagePath: string | null | undefined): string | null {
  return imagePath ? `${GRAND_ARCHIVE_API_ROOT}${imagePath}` : null;
}

export function grandArchiveBackImageUrl(
  edition: GrandArchiveEdition,
): string | null {
  const orientations = edition.other_orientations ?? [];
  const back =
    orientations.find(
      (orientation) =>
        orientation.edition?.orientation === GRAND_ARCHIVE_BACK_ORIENTATION,
    ) ?? orientations[0];
  return imageUrlOf(back?.edition?.image);
}

export function normalizeGrandArchiveEdition(
  source: GrandArchiveCard,
  edition: GrandArchiveEdition,
): PlayingCard {
  const card = withoutEditions(source);
  const image = imageUrlOf(edition.image);
  const backImage = grandArchiveBackImageUrl(edition);
  const types = card.types.map(titleCase).join(" ");
  const subtypes = card.subtypes.map(titleCase).join(" ");
  const toughness = card.life ?? card.durability;

  return {
    id: edition.slug,
    name: card.name,
    image: image ? { small: image, normal: image } : null,
    backImage: backImage ? { small: backImage, normal: backImage } : null,
    set: edition.set.prefix,
    setName: edition.set.name,
    collectorNumber: edition.collector_number,
    rarity: (GRAND_ARCHIVE_RARITY_NAMES[edition.rarity] ?? "").toLowerCase(),
    typeLine: subtypes ? `${types} - ${subtypes}` : types,
    text: edition.effect_raw || card.effect_raw || undefined,
    power: card.power != null ? String(card.power) : undefined,
    toughness: toughness != null ? String(toughness) : undefined,
    colorIdentity: card.elements.map(titleCase),
    artist: edition.illustrator || undefined,
    price: null,
    priceFoil: null,
    sourceUrl: `${GRAND_ARCHIVE_INDEX_URL}/edition/${edition.slug}`,
    cmc: card.cost_memory ?? card.cost_reserve ?? undefined,
    raw: { card, edition },
  };
}

export function findGrandArchiveEdition(
  card: GrandArchiveCard,
  slug: string,
): GrandArchiveEdition | undefined {
  return card.editions.find((edition) => edition.slug === slug);
}

export async function fetchCardByEditionSlug(
  slug: string,
  baseUrl: string,
): Promise<{ card: GrandArchiveCard | null; url: string; status: number }> {
  const url = grandArchiveSearchUrl(baseUrl, { edition_slug: slug });
  const res = await fetchCardApi(url, { headers: CARD_API_HEADERS });
  if (!res.ok) return { card: null, url, status: res.status };
  const json = (await res.json()) as GrandArchiveSearchResponse;
  const card = json.data.find((c) => findGrandArchiveEdition(c, slug)) ?? null;
  return { card, url, status: res.status };
}

export const grandArchiveAdapter: CardSearchAdapter = {
  defaultUrl: GRAND_ARCHIVE_DEFAULT_URL,
  normalizeStored: (raw, id) => {
    const card = raw as GrandArchiveCard;
    const edition = findGrandArchiveEdition(card, id);
    return edition ? normalizeGrandArchiveEdition(card, edition) : null;
  },
  releasedAtSql: sql`(SELECT own_edition->'set'->>'release_date' FROM jsonb_array_elements(data->'editions') AS own_edition WHERE own_edition->>'slug' = card_id LIMIT 1)`,
  tcgplayer: {
    categoryId: 74,
    subTypes: () => ({ price: ["Normal", "Foil"], priceFoil: ["Foil"] }),
    productMatch: (card) => {
      const { card: source, edition } = card.raw as {
        card: Omit<GrandArchiveCard, "editions">;
        edition: GrandArchiveEdition;
      };
      const name = matchName(source.name);
      const rarity = GRAND_ARCHIVE_RARITY_NAMES[edition.rarity];
      const anyRarity = GRAND_ARCHIVE_PROMO_RARITIES.has(edition.rarity);
      return {
        numbers: [edition.collector_number],
        accepts: (product) =>
          matchName(product.name) === name &&
          (anyRarity || !product.rarity || product.rarity === rarity),
        requiredGroupNames: [edition.set.name],
      };
    },
  },
};
