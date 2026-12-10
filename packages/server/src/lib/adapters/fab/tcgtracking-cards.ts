import {
  FAB_ART_VARIATION_CODES,
  FAB_COLLECTOR_NUMBER_PATTERN,
  FAB_EXT_KEYS,
  FAB_GENERATED_CARD_ID_SEPARATOR_PATTERN,
  FAB_NO_EDITION,
  FAB_PITCH_BY_COLOR,
  FAB_PRODUCT_FINISH_TAGS,
  FAB_PRODUCT_NUMBER_SUFFIX_PATTERN,
  FAB_PRODUCT_NUMBER_TAG_PATTERN,
  FAB_PRODUCT_TRAILING_TAG_PATTERN,
  FAB_RARITY_CODES,
  FAB_STANDARD_FOILING,
  FAB_TCGPLAYER_EDITION_CODES,
  FAB_TCGPLAYER_FOILING_CODES,
  FAB_TCGPLAYER_FOIL_NAMES,
} from "../../constants/card-search";
import { TCGPLAYER_PRODUCT_URL_ROOT } from "../../constants/urls";
import { withRawData } from "../../card-search/with-raw-data";
import type { SyncSourceCard } from "../../interfaces/card-search";
import type {
  FabProductFinish,
  FabProductName,
  FabStoredPrintingIds,
  FleshcubeCard,
  FleshcubePrinting,
} from "../../interfaces/fleshcube";
import type {
  TcgtrackingCatalogEntry,
  TcgtrackingSku,
} from "../../interfaces/tcgtracking";
import { tcgtrackingCardImage } from "../../tcgtracking/catalog";
import { extText, extValues, htmlToPlainText } from "../../tcgtracking/fallback";
import { fabProductFinishKey } from "./stored-printing-keys";

export function fabProductName(productName: string): FabProductName {
  let name = productName.replace(FAB_PRODUCT_NUMBER_SUFFIX_PATTERN, "").trim();
  let color: string | null = null;
  const artVariations: string[] = [];
  for (;;) {
    const match = name.match(FAB_PRODUCT_TRAILING_TAG_PATTERN);
    if (!match || match.index === undefined) break;
    const tag = match[1].trim();
    if (FAB_PITCH_BY_COLOR[tag] && !color) {
      color = tag;
    } else if (
      !FAB_PRODUCT_FINISH_TAGS.has(tag) &&
      !FAB_PRODUCT_NUMBER_TAG_PATTERN.test(tag)
    ) {
      artVariations.unshift(FAB_ART_VARIATION_CODES[tag] ?? tag);
    }
    const remainingName = name.slice(0, match.index).trim();
    if (!remainingName) break;
    name = remainingName;
  }
  return { name, color, artVariations };
}

function finishOfVariant(variant: string): FabProductFinish {
  const editionCode = FAB_TCGPLAYER_EDITION_CODES.find(([prefix]) =>
    variant.startsWith(prefix),
  );
  const foilName = editionCode ? variant.slice(editionCode[0].length) : variant;
  const foiling =
    FAB_TCGPLAYER_FOILING_CODES.find(([pattern]) => pattern.test(foilName))?.[1] ??
    FAB_STANDARD_FOILING;
  return {
    edition: editionCode?.[1] ?? FAB_NO_EDITION,
    foiling,
    tcgplayerSubType: variant,
  };
}

export function fabProductFinishes(
  skus: TcgtrackingSku[] | undefined,
): FabProductFinish[] {
  const variants = [...new Set((skus ?? []).map((sku) => sku.variant).filter(Boolean))];
  if (variants.length === 0) {
    return [
      {
        edition: FAB_NO_EDITION,
        foiling: FAB_STANDARD_FOILING,
        tcgplayerSubType: FAB_TCGPLAYER_FOIL_NAMES[FAB_STANDARD_FOILING],
      },
    ];
  }
  return variants.map(finishOfVariant);
}

function collectorNumberOf(entry: TcgtrackingCatalogEntry): {
  cardId: string;
  setId: string;
} | null {
  const printed = entry.product.number?.split("//")[0]?.trim();
  if (!printed) return null;
  const match = printed.match(FAB_COLLECTOR_NUMBER_PATTERN);
  if (match) return { cardId: match[0], setId: match[1] };
  return {
    cardId: printed,
    setId: entry.set.abbreviation?.trim() || String(entry.set.id),
  };
}

function generatedCardUniqueId({ name, color }: FabProductName): string {
  return [name, color ?? ""]
    .join(" ")
    .toLowerCase()
    .replace(FAB_GENERATED_CARD_ID_SEPARATOR_PATTERN, "-")
    .replace(/^-+|-+$/g, "");
}

function nullableExtText(
  ext: Record<string, unknown>,
  keys: readonly string[],
): string | null {
  return extText(ext, keys) ?? null;
}

function cardFieldsOf(
  entry: TcgtrackingCatalogEntry,
  productName: FabProductName,
): Omit<FleshcubeCard, "uniqueId" | "cardPrintings"> {
  const ext = entry.product.ext_data ?? {};
  const talents = extValues(ext, FAB_EXT_KEYS.talent);
  const classes = extValues(ext, FAB_EXT_KEYS.class);
  const cardTypes = extValues(ext, FAB_EXT_KEYS.cardType);
  const subTypes = extValues(ext, FAB_EXT_KEYS.cardSubType);
  const mainTypes = [...talents, ...classes, ...cardTypes];
  const typeText = mainTypes.length
    ? `${mainTypes.join(" ")}${subTypes.length ? ` - ${subTypes.join(" ")}` : ""}`
    : null;
  const functionalText = nullableExtText(ext, FAB_EXT_KEYS.text);
  return {
    name: productName.name,
    color: productName.color,
    pitch:
      nullableExtText(ext, FAB_EXT_KEYS.pitch) ??
      (productName.color ? FAB_PITCH_BY_COLOR[productName.color] : null),
    cost: nullableExtText(ext, FAB_EXT_KEYS.cost),
    power: nullableExtText(ext, FAB_EXT_KEYS.power),
    defense: nullableExtText(ext, FAB_EXT_KEYS.defense),
    health: nullableExtText(ext, FAB_EXT_KEYS.life),
    intelligence: nullableExtText(ext, FAB_EXT_KEYS.intellect),
    arcane: null,
    types: [...mainTypes, ...subTypes],
    traits: [],
    keywords: [],
    functionalText,
    functionalTextPlain: htmlToPlainText(functionalText ?? undefined) ?? null,
    typeText,
  };
}

function printingsOf(
  entry: TcgtrackingCatalogEntry,
  productName: FabProductName,
  skus: TcgtrackingSku[] | undefined,
  stored: FabStoredPrintingIds,
): { printings: FleshcubePrinting[]; storedCardUniqueId: string | undefined } {
  const number = collectorNumberOf(entry);
  if (!number) return { printings: [], storedCardUniqueId: undefined };
  const productId = entry.product.id;
  const flavorText = nullableExtText(entry.product.ext_data ?? {}, FAB_EXT_KEYS.flavorText);
  const printingsById = new Map<string, FleshcubePrinting>();
  let storedCardUniqueId: string | undefined;
  for (const finish of fabProductFinishes(skus)) {
    const storedPrinting = stored.byProductFinish.get(
      fabProductFinishKey(productId, finish.tcgplayerSubType),
    );
    storedCardUniqueId ||= storedPrinting?.cardUniqueId || undefined;
    const edition = storedPrinting?.edition || finish.edition;
    const foiling = storedPrinting?.foiling || finish.foiling;
    const uniqueId = storedPrinting?.printingId ?? `${productId}-${edition}${foiling}`;
    if (printingsById.has(uniqueId)) continue;
    printingsById.set(uniqueId, {
      uniqueId,
      setPrintingUniqueId: `${entry.set.id}-${edition}`,
      cardId: number.cardId,
      setId: number.setId,
      edition,
      foiling,
      rarity: FAB_RARITY_CODES[entry.product.rarity ?? ""] ?? "",
      expansionSlot: false,
      artists: [],
      artVariations: productName.artVariations,
      flavorText,
      flavorTextPlain: htmlToPlainText(flavorText ?? undefined) ?? null,
      imageUrl: tcgtrackingCardImage(productId).normal,
      imageRotationDegrees: 0,
      tcgplayerProductId: String(productId),
      tcgplayerUrl: `${TCGPLAYER_PRODUCT_URL_ROOT}/${productId}`,
      tcgPlayerPrice: null,
    });
  }
  return { printings: [...printingsById.values()], storedCardUniqueId };
}

export function buildFabSyncCards(
  entries: TcgtrackingCatalogEntry[],
  skusByProductId: Map<number, TcgtrackingSku[]>,
  stored: FabStoredPrintingIds,
): SyncSourceCard[] {
  const cardsByKey = new Map<string, FleshcubeCard>();
  for (const entry of entries) {
    const productName = fabProductName(entry.product.name);
    const { printings, storedCardUniqueId } = printingsOf(
      entry,
      productName,
      skusByProductId.get(entry.product.id),
      stored,
    );
    if (printings.length === 0) continue;
    const key = generatedCardUniqueId(productName);
    const card = cardsByKey.get(key);
    if (card) {
      card.cardPrintings.push(...printings);
      if (storedCardUniqueId && card.uniqueId === key) card.uniqueId = storedCardUniqueId;
      continue;
    }
    cardsByKey.set(key, {
      uniqueId: storedCardUniqueId ?? key,
      ...cardFieldsOf(entry, productName),
      cardPrintings: printings,
    });
  }
  return [...cardsByKey.values()].flatMap((card) =>
    card.cardPrintings.map((printing) =>
      withRawData(
        {
          id: printing.uniqueId,
          name: card.name,
          setCode: printing.setId,
          imageUrl: printing.imageUrl ?? undefined,
        },
        card,
      ),
    ),
  );
}
