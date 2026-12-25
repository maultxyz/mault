import type { PlayingCard } from "@magic-vault/shared";
import {
  SCRYFALL_ETCHED_FINISH,
  SCRYFALL_KNOWN_FOIL_TYPES,
  SCRYFALL_FOIL_TYPES_BY_FINISH,
  SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE,
  SCRYFALL_TCGPLAYER_ETCHED_TAG,
  SCRYFALL_TCGPLAYER_FOIL_SUBTYPES,
  SCRYFALL_TCGPLAYER_FOIL_TAG_PATTERN,
  SCRYFALL_TCGPLAYER_NAME_TAG_PATTERN,
} from "../../constants/card-search";
import type { TcgplayerFinishProduct } from "../../interfaces/card-search";
import type { ScryfallApiCard, ScryfallTcgplayerProductName } from "../../interfaces/scryfall";
import type { TcgtrackingFinishProduct, TcgtrackingProduct } from "../../interfaces/tcgtracking";
import { tcgtrackingFinishProductsOf } from "../../tcgtracking/finish-products";
import { scryfallFoilPrintingVariants, scryfallFoilTreatment } from "./foil-printings";

function foilTypeOfTag(tag: string): string | null {
  if (tag === SCRYFALL_TCGPLAYER_ETCHED_TAG) return SCRYFALL_FOIL_TYPES_BY_FINISH.etched;
  const treatmentName = SCRYFALL_TCGPLAYER_FOIL_TAG_PATTERN.exec(tag)?.[1];
  if (!treatmentName) return null;
  const treatment = scryfallFoilTreatment(treatmentName);
  return (treatment && SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE[treatment]) || treatmentName;
}

export function parseScryfallTcgplayerProductName(name: string): ScryfallTcgplayerProductName {
  const tag = SCRYFALL_TCGPLAYER_NAME_TAG_PATTERN.exec(name);
  const foilType = tag ? foilTypeOfTag(tag[1].trim()) : null;
  return tag && foilType
    ? { baseName: name.slice(0, tag.index).trim(), foilType }
    : { baseName: name.trim(), foilType: null };
}

export function scryfallMainProduct(products: TcgtrackingProduct[]): TcgtrackingProduct | null {
  const plainProducts = products.filter(
    (product) => parseScryfallTcgplayerProductName(product.name).foilType === null,
  );
  const candidates = plainProducts.length > 0 ? plainProducts : products;
  return candidates.length === 1 ? candidates[0] : null;
}

export function scryfallSeparateFoilProducts(
  product: TcgtrackingProduct,
  setProducts: TcgtrackingProduct[],
): TcgtrackingFinishProduct[] {
  const { baseName, foilType } = parseScryfallTcgplayerProductName(product.name);
  if (foilType !== null || !product.scryfall_id) return [];
  return setProducts.flatMap((sibling) => {
    if (sibling.id === product.id || sibling.scryfall_id !== product.scryfall_id) return [];
    const siblingName = parseScryfallTcgplayerProductName(sibling.name);
    return siblingName.foilType !== null && siblingName.baseName === baseName
      ? [{ foilType: siblingName.foilType, productId: sibling.id }]
      : [];
  });
}

export function scryfallFinishProducts(card: PlayingCard): TcgplayerFinishProduct[] {
  const etchedProductId = (card.raw as ScryfallApiCard | undefined)?.tcgplayer_etched_id;
  const etchedFoilType = SCRYFALL_FOIL_TYPES_BY_FINISH.etched;
  const finishProducts = tcgtrackingFinishProductsOf(card).filter(
    ({ foilType }) => !etchedProductId || foilType !== etchedFoilType,
  );
  if (etchedProductId) finishProducts.push({ foilType: etchedFoilType, productId: etchedProductId });
  return finishProducts.map((finishProduct) => ({
    ...finishProduct,
    subTypes: SCRYFALL_TCGPLAYER_FOIL_SUBTYPES,
  }));
}

export function scryfallMainFoilTypes(card: PlayingCard): string[] {
  const finishes = (card.raw as ScryfallApiCard | undefined)?.finishes ?? [];
  if (!finishes.some((finish) => SCRYFALL_FOIL_TYPES_BY_FINISH[finish])) return [];
  return SCRYFALL_KNOWN_FOIL_TYPES.filter((foilType) =>
    scryfallMainProductHasFoilType(card, foilType),
  );
}

export function scryfallMainProductHasFoilType(card: PlayingCard, foilType: string): boolean {
  if (!SCRYFALL_KNOWN_FOIL_TYPES.includes(foilType)) return false;
  const finishes = (card.raw as ScryfallApiCard | undefined)?.finishes ?? [];
  if (scryfallFoilTreatment(foilType) === SCRYFALL_ETCHED_FINISH && finishes.includes("foil")) {
    return false;
  }
  return scryfallFoilPrintingVariants.matchesFoilType(card, foilType);
}
