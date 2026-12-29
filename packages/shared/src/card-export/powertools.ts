import { finishFamily } from "../card-finishes";
import {
  CARD_LANGUAGE_NAMES,
  POWERTOOLS_FINISH_FAMILY_TOKENS,
  POWERTOOLS_FINISH_PATTERN_TOKENS,
} from "../constants/card-export.constant";
import {
  FIRST_EDITION_STAMP,
  UNLIMITED_EDITION_STAMP,
} from "../constants/yugioh-editions.constant";
import {
  POKEMON_FINISH_BASE_LABELS,
  POKEMON_STANDARD_VARIANT_SIZE,
} from "../constants/pokemon-variants.constant";
import { pokemonFinishPatternLabel, pokemonStampLabel } from "../pokemon-variants";
import { cardPriceFor } from "../price-source";
import type { ExportAdapter, GroupedEntry } from "../interfaces/card-export.interface";
import { csvEscape, listingPriceOr } from "./base";
import { cardmarketProductIdOf } from "./cardmarket-product";

const FINISH_PATTERN_MATCH = /\s*\(([^)]*)\)$/;
const REGULAR_FINISH_TOKEN = "Regular";

interface PowertoolsVariantDetail {
  type?: string;
  foil?: string;
  size?: string;
  stamp?: string[];
  thirdParty?: { cardmarket?: number | null };
}

interface PowertoolsCardRaw {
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

function ownVariantProductId(
  variants: PowertoolsVariantDetail[],
  raw: PowertoolsCardRaw,
  mainProductId: number | null,
): number | null {
  const productIds = new Set(variants.map((variant) => variant.thirdParty?.cardmarket ?? null));
  if (productIds.size !== 1) return null;
  const [productId] = productIds;
  return productId === raw.pricing?.cardmarket?.idProduct ? mainProductId : productId;
}

function powertoolsProductId({ card, isFoil, foilType, stamp }: GroupedEntry): number | null {
  const raw = card.raw as PowertoolsCardRaw | undefined;
  const mainProductId = cardmarketProductIdOf(card, isFoil);
  const variants = (raw?.variants_detailed ?? []).filter(
    (variant) =>
      (variant.size ?? POKEMON_STANDARD_VARIANT_SIZE) === POKEMON_STANDARD_VARIANT_SIZE,
  );
  if (!raw || variants.length === 0) return mainProductId;

  const family = finishFamily(foilType ?? "");
  const variantType = !isFoil
    ? "normal"
    : family === POKEMON_FINISH_BASE_LABELS.reverse
      ? "reverse"
      : "holo";
  if (stamp && stamp !== UNLIMITED_EDITION_STAMP) {
    const stampedVariants = variants.filter(
      (variant) =>
        variant.type === variantType &&
        !!variant.stamp?.length &&
        pokemonStampLabel(variant.stamp) === stamp,
    );
    const isFirstEditionInMainProduct =
      stamp === FIRST_EDITION_STAMP &&
      stampedVariants.every((variant) => variant.thirdParty?.cardmarket == null);
    return isFirstEditionInMainProduct
      ? mainProductId
      : ownVariantProductId(stampedVariants, raw, mainProductId);
  }

  const finishVariants = variants.filter(
    (variant) => variant.type === variantType && !variant.stamp?.length,
  );
  const pattern = foilType?.match(FINISH_PATTERN_MATCH)?.[1];
  if (isFoil && pattern) {
    return ownVariantProductId(
      finishVariants.filter(
        (variant) => variant.foil && pokemonFinishPatternLabel(variant.foil) === pattern,
      ),
      raw,
      mainProductId,
    );
  }
  return finishVariants.length > 0 ? mainProductId : null;
}

function powertoolsCardmarketId(entry: GroupedEntry): string {
  return String(powertoolsProductId(entry) ?? "");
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
    productId: powertoolsCardmarketId,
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
    const { card, quantity, isFoil, foilType, stamp, condition, cardmarketCondition, language } = entry;
    const finishType = powertoolsFinishType(isFoil, foilType);
    return [
      powertoolsCardmarketId(entry),
      String(quantity),
      csvEscape(card.name),
      csvEscape(card.setName),
      card.collectorNumber.trim(),
      ctx.writesCardmarketConditions ? cardmarketCondition : condition,
      CARD_LANGUAGE_NAMES[language] ?? language,
      stamp === FIRST_EDITION_STAMP ? "true" : "",
      finishType.startsWith("Reverse") ? "true" : "",
      "",
      listingPriceOr(entry, ctx, powertoolsPrice(entry)),
      "",
      finishType,
      "",
    ];
  },
};
