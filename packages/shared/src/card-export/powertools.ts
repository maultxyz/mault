import { finishFamily } from "../card-finishes";
import {
  CARD_LANGUAGE_NAMES,
  POWERTOOLS_FINISH_FAMILY_TOKENS,
  POWERTOOLS_FINISH_PATTERN_TOKENS,
} from "../constants/card-export.constant";
import { cardPriceFor } from "../price-source";
import type { ExportAdapter, GroupedEntry } from "../interfaces/card-export.interface";
import { csvEscape, listingPriceOr } from "./base";

const FINISH_PATTERN_MATCH = /\s*\(([^)]*)\)$/;
const REGULAR_FINISH_TOKEN = "Regular";

interface PowertoolsVariantDetail {
  type?: string;
  stamp?: string[];
  thirdParty?: { cardmarket?: number | null };
}

interface PowertoolsCardRaw {
  variants?: { firstEdition?: boolean };
  variants_detailed?: PowertoolsVariantDetail[];
  pricing?: { cardmarket?: { idProduct?: number } };
}

function compactFinishToken(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "");
}

function powertoolsFinishType(isFoil: boolean, foilType: string | undefined): string {
  if (!isFoil) return REGULAR_FINISH_TOKEN;
  const family = finishFamily(foilType ?? "");
  const familyToken = POWERTOOLS_FINISH_FAMILY_TOKENS[family] ?? compactFinishToken(family);
  const pattern = foilType?.match(FINISH_PATTERN_MATCH)?.[1];
  if (!pattern) return familyToken;
  const patternToken = POWERTOOLS_FINISH_PATTERN_TOKENS[pattern] ?? compactFinishToken(pattern);
  return familyToken.startsWith("Reverse")
    ? `Reverse${patternToken}Holo`
    : `${patternToken}Holo`;
}

function powertoolsCardmarketId(
  raw: PowertoolsCardRaw | undefined,
  isFoil: boolean,
  foilType: string | undefined,
): string {
  if (!raw) return "";
  const family = isFoil ? finishFamily(foilType ?? "") : "";
  const variantType = !isFoil
    ? "normal"
    : family === "Reverse Holo"
      ? "reverse"
      : "holo";
  const variants = raw.variants_detailed ?? [];
  const match = variants.find((variant) => variant.type === variantType && !variant.stamp?.length);
  if (variants.length > 0 && !match) return "";
  const id = match?.thirdParty?.cardmarket ?? raw.pricing?.cardmarket?.idProduct;
  return id != null ? String(id) : "";
}

function powertoolsPrice({ card, isFoil, foilType, stamp }: GroupedEntry): string {
  const eur = cardPriceFor(card, { isFoil, foilType, stamp }, "cardmarket");
  return eur != null ? eur.toFixed(2) : "";
}

export const powertoolsAdapter: ExportAdapter = {
  key: "powertools",
  label: "Powertools",
  filenameSlug: "powertools",
  groupBy: "card-foil",
  games: ["pokemon"],
  marketplace: "cardmarket",
  productMatch: {
    source: "cardmarket",
    productId: ({ card, isFoil, foilType }) =>
      powertoolsCardmarketId(card.raw as PowertoolsCardRaw | undefined, isFoil, foilType),
  },
  listingPriceCurrency: "EUR",
  headers: () => [
    "cardmarketId",
    "quantity",
    "name",
    "set",
    "cn",
    "condition",
    "language",
    "isFirstEd",
    "isReverseHolo",
    "isSigned",
    "price",
    "comment",
    "finishType",
    "buyPrice",
  ],
  row: (entry, ctx) => {
    const { card, quantity, isFoil, foilType, condition, language } = entry;
    const raw = card.raw as PowertoolsCardRaw | undefined;
    const finishType = powertoolsFinishType(isFoil, foilType);
    return [
      powertoolsCardmarketId(raw, isFoil, foilType),
      String(quantity),
      csvEscape(card.name),
      csvEscape(card.setName),
      card.collectorNumber.trim(),
      condition,
      CARD_LANGUAGE_NAMES[language] ?? language,
      raw?.variants?.firstEdition ? "true" : "",
      finishType.startsWith("Reverse") ? "true" : "",
      "",
      listingPriceOr(entry, ctx, powertoolsPrice(entry)),
      "",
      finishType,
      "",
    ];
  },
};
