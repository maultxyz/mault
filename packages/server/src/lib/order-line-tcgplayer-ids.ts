import { setNameKey, stripNameSuffix, type OrderLineInput } from "@magic-vault/shared";
import { eq, inArray, or } from "drizzle-orm";
import { singleStatementDb } from "../db";
import { tcgplayerProducts, tcgplayerSkus } from "../db/schema";
import { ORDER_LINE_CARD_NAME_FACE_SEPARATOR } from "./constants/business";
import { TCGPLAYER_SKU_CONDITION_COLUMNS } from "./constants/tcgtracking";

const SKU_COLUMNS = Object.values(TCGPLAYER_SKU_CONDITION_COLUMNS);

function namesAgree(lineName: string, productName: string | undefined): boolean {
  if (!productName) return false;
  const keyOf = (name: string) =>
    setNameKey(stripNameSuffix(name).split(ORDER_LINE_CARD_NAME_FACE_SEPARATOR)[0]);
  return keyOf(lineName) !== "" && keyOf(lineName) === keyOf(productName);
}

export function isCertainlyProductId(lineName: string, productName: string | undefined): boolean {
  return lineName ? namesAgree(lineName, productName) : productName !== undefined;
}

export function isSkuIdOfLine(
  lineName: string,
  productName: string | undefined,
  skuProductName: string | undefined,
): boolean {
  if (skuProductName === undefined || isCertainlyProductId(lineName, productName)) return false;
  return !lineName || namesAgree(lineName, skuProductName);
}

async function loadProductNames(productIds: number[]): Promise<Map<number, string>> {
  const rows = await singleStatementDb
    .select({ productId: tcgplayerProducts.productId, name: tcgplayerProducts.name })
    .from(tcgplayerProducts)
    .where(inArray(tcgplayerProducts.productId, productIds));
  return new Map(rows.map(({ productId, name }) => [productId, name]));
}

async function loadSkuProductNames(skuIds: number[]): Promise<Map<number, string>> {
  const rows = await singleStatementDb
    .select({ sku: tcgplayerSkus, name: tcgplayerProducts.name })
    .from(tcgplayerSkus)
    .innerJoin(tcgplayerProducts, eq(tcgplayerProducts.productId, tcgplayerSkus.productId))
    .where(or(...SKU_COLUMNS.map((column) => inArray(tcgplayerSkus[column], skuIds))));
  return new Map(
    rows.flatMap(({ sku, name }) =>
      SKU_COLUMNS.flatMap((column) => (sku[column] === null ? [] : [[sku[column], name] as const])),
    ),
  );
}

export async function withTcgplayerSkuIds<T extends OrderLineInput>(lines: T[]): Promise<T[]> {
  const idToCheckOf = (line: T) => (line.tcgplayerSkuId ? null : (line.tcgplayerProductId ?? null));
  const ids = [...new Set(lines.flatMap((line) => idToCheckOf(line) ?? []))];
  if (ids.length === 0) return lines;
  const productNames = await loadProductNames(ids);
  const uncertainIds = [
    ...new Set(
      lines.flatMap((line) => {
        const id = idToCheckOf(line);
        return id && !isCertainlyProductId(line.name, productNames.get(id)) ? [id] : [];
      }),
    ),
  ];
  if (uncertainIds.length === 0) return lines;
  const skuProductNames = await loadSkuProductNames(uncertainIds);
  return lines.map((line) => {
    const id = idToCheckOf(line);
    const skuProductName = id ? skuProductNames.get(id) : undefined;
    if (!id || !isSkuIdOfLine(line.name, productNames.get(id), skuProductName)) return line;
    return {
      ...line,
      name: line.name || stripNameSuffix(skuProductName ?? ""),
      tcgplayerProductId: null,
      tcgplayerSkuId: id,
    };
  });
}
