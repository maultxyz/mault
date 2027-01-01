import {
  ORDER_CONDITION_FOIL_PATTERN,
  ORDER_CONDITION_PATTERNS,
  ORDER_FOIL_PATTERN,
  ORDER_IMPORT_HEADER_ALIASES,
  ORDER_LINE_CARDMARKET_ID_LABEL,
  ORDER_LINE_IDENTIFYING_FIELDS,
  ORDER_LINE_PRODUCT_ID_LABEL_SEPARATOR,
  ORDER_LINE_PRODUCT_ID_MAX,
  ORDER_LINE_TCGPLAYER_ID_LABEL,
  ORDER_LINE_QUANTITY_MAX,
  ORDER_LINE_TEXT_MAX_LENGTH,
  ORDER_LINES_MAX,
  ORDER_NON_FOIL_PATTERN,
  SHOPIFY_ORDER_HEADERS,
  TCGPLAYER_DETECT_HEADERS,
  TCGPLAYER_PULL_SHEET_FOOTER_PATTERN,
} from "./constants/business.constant";
import { DECKLIST_PRINTING_SUFFIX_PATTERN } from "./constants/pick-list.constant";
import { ORDER_SORT_NAME_NUMBER_SUFFIX_PATTERN } from "./constants/order-sort.constant";
import type {
  OrderImport,
  OrderLine,
  OrderLineInput,
  OrderSource,
} from "./interfaces/business.interface";
import type { CardCondition, ConditionScale } from "./interfaces/card-condition.interface";
import { isCardCondition } from "./card-condition";
import { conditionFieldsFromCardmarketText, conditionGradeOf } from "./card-condition-scales";
import { DEFAULT_CONDITION_SCALE } from "./constants/card-condition.constant";
import { cardLanguageFromText } from "./card-language";
import { parseDecklist } from "./pick-list";

type OrderField = keyof typeof ORDER_IMPORT_HEADER_ALIASES;

export function parseCsvRows(text: string): string[][] {
  const source = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (inQuotes) {
      if (char === '"' && source[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === "," || char === "\t") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter(
    (r) =>
      r.some((cell) => cell.trim() !== "") &&
      !TCGPLAYER_PULL_SHEET_FOOTER_PATTERN.test(r[0].trim()),
  );
}

export function cleanText(value: string | undefined): string | null {
  const text = value?.trim().slice(0, ORDER_LINE_TEXT_MAX_LENGTH);
  return text ? text : null;
}

export function conditionFromText(
  value: string | null | undefined,
): CardCondition | null {
  const text = value?.trim();
  if (!text) return null;
  const upper = text.toUpperCase();
  if (isCardCondition(upper)) return upper;
  return (
    ORDER_CONDITION_PATTERNS.find(({ pattern }) => pattern.test(text))
      ?.condition ?? null
  );
}

export function orderLineConditionFields(
  value: string | null | undefined,
  conditionScale: ConditionScale,
): Pick<OrderLineInput, "condition" | "cardmarketCondition"> {
  const cardmarketFields =
    conditionScale === "cardmarket" ? conditionFieldsFromCardmarketText(value) : null;
  return cardmarketFields ?? { condition: conditionFromText(value) };
}

export function orderImportConditionScale(
  headers: string[],
  conditionScale: ConditionScale,
): ConditionScale {
  return detectSource(headers.map((header) => header.trim().toLowerCase())) === "generic"
    ? conditionScale
    : DEFAULT_CONDITION_SCALE;
}

export function orderLineConditionGrade(
  line: Pick<OrderLineInput, "condition" | "cardmarketCondition">,
  conditionScale: ConditionScale,
): string | null {
  return line.condition || line.cardmarketCondition ? conditionGradeOf(line, conditionScale) : null;
}

export function foilFromText(value: string | null | undefined): boolean | null {
  const text = value?.trim();
  if (!text) return null;
  if (/^(true|yes|y|1)$/i.test(text)) return true;
  if (/^(false|no|n|0)$/i.test(text)) return false;
  if (ORDER_NON_FOIL_PATTERN.test(text)) return false;
  if (ORDER_FOIL_PATTERN.test(text)) return true;
  return null;
}

export function foilFromCondition(value: string | null | undefined): boolean | null {
  if (!value) return null;
  if (ORDER_NON_FOIL_PATTERN.test(value)) return false;
  return ORDER_CONDITION_FOIL_PATTERN.test(value) ? true : null;
}

export function parsePrice(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseFloat(value.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function parseProductId(value: unknown): number | null {
  const text = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d+$/.test(text)) return null;
  const id = Number(text);
  return id > 0 && id <= ORDER_LINE_PRODUCT_ID_MAX ? id : null;
}

export function parseQuantity(value: string | undefined): number {
  const parsed = Number.parseInt(value?.replace(/[^0-9]/g, "") ?? "", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, ORDER_LINE_QUANTITY_MAX);
}

function findColumn(headers: string[], aliases: readonly string[]): number {
  for (const alias of aliases) {
    const index = headers.indexOf(alias);
    if (index !== -1) return index;
  }
  return -1;
}

export function stripNameSuffix(value: string): string {
  let name = value.trim();
  for (;;) {
    const next = name
      .replace(DECKLIST_PRINTING_SUFFIX_PATTERN, "")
      .replace(ORDER_SORT_NAME_NUMBER_SUFFIX_PATTERN, "")
      .trim();
    if (next === name || !next) return name;
    name = next;
  }
}

export function splitShopifyName(value: string): {
  name: string;
  condition: CardCondition | null;
  isFoil: boolean | null;
} {
  const [base, ...variantParts] = value.split(" - ");
  const variant = variantParts.join(" - ");
  return {
    name: stripNameSuffix(base) || value.trim(),
    condition: conditionFromText(variant),
    isFoil: foilFromText(variant),
  };
}

export function detectSource(headers: string[]): OrderSource {
  if (headers.includes(SHOPIFY_ORDER_HEADERS.name)) return "shopify";
  if (headers.some((h) => TCGPLAYER_DETECT_HEADERS.includes(h))) {
    return "tcgplayer";
  }
  return "generic";
}

function parseShopifyRows(headers: string[], rows: string[][]) {
  const col = (name: string) => headers.indexOf(name);
  const nameCol = col(SHOPIFY_ORDER_HEADERS.name);
  const qtyCol = col(SHOPIFY_ORDER_HEADERS.quantity);
  const priceCol = col(SHOPIFY_ORDER_HEADERS.unitPrice);
  const orderCol = col(SHOPIFY_ORDER_HEADERS.orderRef);
  const lines: OrderLineInput[] = [];
  let skipped = 0;
  for (const row of rows) {
    const raw = cleanText(row[nameCol]);
    if (!raw) {
      skipped++;
      continue;
    }
    const { name, condition, isFoil } = splitShopifyName(raw);
    lines.push({
      name,
      condition,
      isFoil,
      quantity: parseQuantity(row[qtyCol]),
      unitPrice: parsePrice(row[priceCol]),
      orderRef: cleanText(row[orderCol]),
    });
  }
  return { lines, skipped };
}

function parseMappedRows(headers: string[], rows: string[][], conditionScale: ConditionScale) {
  const columns = Object.fromEntries(
    (Object.keys(ORDER_IMPORT_HEADER_ALIASES) as OrderField[]).map((field) => [
      field,
      findColumn(headers, ORDER_IMPORT_HEADER_ALIASES[field]),
    ]),
  ) as Record<OrderField, number>;
  const cell = (row: string[], field: OrderField) =>
    columns[field] === -1 ? undefined : row[columns[field]];
  const lines: OrderLineInput[] = [];
  let skipped = 0;
  for (const row of rows) {
    const rawName = cleanText(cell(row, "name"));
    const name = rawName ? stripNameSuffix(rawName) : null;
    const tcgplayerProductId = parseProductId(cell(row, "tcgplayerId"));
    const cardmarketProductId = parseProductId(cell(row, "cardmarketId"));
    if (!name && !tcgplayerProductId && !cardmarketProductId) {
      skipped++;
      continue;
    }
    const conditionText = cell(row, "condition");
    lines.push({
      name: name ?? "",
      tcgplayerProductId,
      tcgplayerSkuId: parseProductId(cell(row, "tcgplayerSkuId")),
      cardmarketProductId,
      setCode: cleanText(cell(row, "setCode")),
      setName: cleanText(cell(row, "setName")),
      collectorNumber: cleanText(cell(row, "collectorNumber")),
      ...orderLineConditionFields(conditionText, conditionScale),
      isFoil:
        foilFromText(cell(row, "foil")) ?? foilFromCondition(conditionText),
      quantity: parseQuantity(cell(row, "quantity")),
      unitPrice: parsePrice(cell(row, "unitPrice")),
      orderRef: cleanText(cell(row, "orderRef")),
      language: cardLanguageFromText(cell(row, "language")),
    });
  }
  return { lines, skipped };
}

export function looksLikeCsv(rows: string[][]): boolean {
  if (rows.length < 2 || rows[0].length < 2) return false;
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return ORDER_LINE_IDENTIFYING_FIELDS.some(
    (field) => findColumn(headers, ORDER_IMPORT_HEADER_ALIASES[field]) !== -1,
  ) || headers.includes(SHOPIFY_ORDER_HEADERS.name);
}

export function parseOrderImport(
  text: string,
  conditionScale: ConditionScale = DEFAULT_CONDITION_SCALE,
): OrderImport {
  const rows = parseCsvRows(text);
  if (!looksLikeCsv(rows)) {
    const lines = parseDecklist(text).map(
      (entry): OrderLineInput => ({
        name: entry.name,
        quantity: entry.quantity,
        setCode: entry.setCode,
        collectorNumber: entry.collectorNumber,
        isFoil: entry.isFoil,
      }),
    );
    return { source: "generic", lines: lines.slice(0, ORDER_LINES_MAX), skipped: 0 };
  }
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const body = rows.slice(1);
  const source = detectSource(headers);
  const { lines, skipped } =
    source === "shopify"
      ? parseShopifyRows(headers, body)
      : parseMappedRows(headers, body, source === "generic" ? conditionScale : DEFAULT_CONDITION_SCALE);
  return {
    source,
    lines: lines.slice(0, ORDER_LINES_MAX),
    skipped: skipped + Math.max(lines.length - ORDER_LINES_MAX, 0),
  };
}

export function orderLineProductIdLabel(
  line: Pick<OrderLineInput, "tcgplayerProductId" | "cardmarketProductId">,
): string {
  return [
    line.tcgplayerProductId ? `${ORDER_LINE_TCGPLAYER_ID_LABEL} #${line.tcgplayerProductId}` : null,
    line.cardmarketProductId ? `${ORDER_LINE_CARDMARKET_ID_LABEL} #${line.cardmarketProductId}` : null,
  ]
    .filter(Boolean)
    .join(ORDER_LINE_PRODUCT_ID_LABEL_SEPARATOR);
}

export function orderLineLabel(line: OrderLineInput): string {
  const name = line.name || orderLineProductIdLabel(line);
  const printing = [line.setCode ?? line.setName, line.collectorNumber]
    .filter(Boolean)
    .join(" ");
  const details = [printing, line.language?.toUpperCase()]
    .filter(Boolean)
    .join(ORDER_LINE_PRODUCT_ID_LABEL_SEPARATOR);
  return details ? `${name} (${details})` : name;
}

export function copyConditionLanguageLabel(copy: {
  condition: string;
  language?: string | null;
}): string {
  return [copy.condition, copy.language?.toUpperCase()]
    .filter(Boolean)
    .join(ORDER_LINE_PRODUCT_ID_LABEL_SEPARATOR);
}

export function toOrderLineInput(line: OrderLine): OrderLineInput {
  return {
    name: line.name,
    setCode: line.setCode,
    setName: line.setName,
    collectorNumber: line.collectorNumber,
    condition: line.condition,
    isFoil: line.isFoil,
    language: line.language,
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    orderRef: line.orderRef,
    tcgplayerProductId: line.tcgplayerProductId ?? null,
    tcgplayerSkuId: line.tcgplayerSkuId ?? null,
    cardmarketProductId: line.cardmarketProductId ?? null,
  };
}

export function orderLineIdentity(line: OrderLineInput): string {
  return JSON.stringify([
    line.name.toLowerCase(),
    line.setCode?.toLowerCase() ?? null,
    line.setName?.toLowerCase() ?? null,
    line.collectorNumber?.toLowerCase() ?? null,
    line.condition ?? null,
    line.isFoil ?? null,
    line.language ?? null,
    line.orderRef?.toLowerCase() ?? null,
    line.tcgplayerProductId ?? null,
    line.cardmarketProductId ?? null,
    line.tcgplayerSkuId ?? null,
  ]);
}

export function addOrderLines(
  lines: OrderLineInput[],
  addedLines: OrderLineInput[],
): OrderLineInput[] {
  const merged = lines.map((line) => ({ ...line }));
  for (const added of addedLines) {
    const identity = orderLineIdentity(added);
    const existing = merged.find((line) => orderLineIdentity(line) === identity);
    if (existing) {
      existing.quantity = Math.min(
        existing.quantity + added.quantity,
        ORDER_LINE_QUANTITY_MAX,
      );
    } else {
      merged.push({ ...added });
    }
  }
  return merged.slice(0, ORDER_LINES_MAX);
}
