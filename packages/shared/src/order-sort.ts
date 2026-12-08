import {
  ORDER_SORT_CSV_HEADERS,
  ORDER_SORT_DOUBLE_FACED_SEPARATOR,
  ORDER_SORT_LINES_MAX,
  ORDER_SORT_MIN_SORTING_BINS,
  ORDER_SORT_NAME_NUMBER_SUFFIX_PATTERN,
  ORDER_SORT_NUMBER_MATCH_SCORE,
  ORDER_SORT_PATH_MAX_DEPTH,
  ORDER_SORT_SET_NAME_MATCH_SCORE,
} from "./constants/order-sort.constant";
import { parseCsvRows, parseQuantity, stripNameSuffix } from "./order-import";
import type {
  OrderSortCardResolution,
  OrderSortCsvParseResult,
  OrderSortGroup,
  OrderSortLine,
  OrderSortLineRange,
  OrderSortMissingLine,
  OrderSortParsedLine,
  OrderSortPass,
  OrderSortProgress,
  OrderSortSection,
} from "./interfaces/order-sort.interface";
import type { ScanRoutingBinContent } from "./interfaces/scan-routing.interface";
import type { BinConfig, BinSet } from "./interfaces/sort-bins.interface";

export function parseOrderSortCsv(text: string): OrderSortCsvParseResult {
  const rows = parseCsvRows(text).map((row) => row.map((cell) => cell.trim()));
  const headerIndex = rows.findIndex(
    (row) =>
      row.includes(ORDER_SORT_CSV_HEADERS.name) &&
      row.includes(ORDER_SORT_CSV_HEADERS.condition),
  );
  if (headerIndex === -1) return { success: false, error: "missingHeaders" };
  const headers = rows[headerIndex];
  const column = (header: string) => headers.indexOf(header);
  const nameColumn = column(ORDER_SORT_CSV_HEADERS.name);
  const setNameColumn = column(ORDER_SORT_CSV_HEADERS.setName);
  const rarityColumn = column(ORDER_SORT_CSV_HEADERS.rarity);
  const numberColumn = column(ORDER_SORT_CSV_HEADERS.number);
  const conditionColumn = column(ORDER_SORT_CSV_HEADERS.condition);
  const quantityColumn = column(ORDER_SORT_CSV_HEADERS.quantity);
  const cell = (row: string[], index: number) => (index === -1 ? "" : (row[index] ?? ""));
  const lines: OrderSortParsedLine[] = [];
  let skipped = 0;
  for (const row of rows.slice(headerIndex + 1)) {
    const name = cell(row, nameColumn);
    if (!name) {
      skipped++;
      continue;
    }
    lines.push({
      position: lines.length + 1,
      name,
      setName: cell(row, setNameColumn),
      number: cell(row, numberColumn),
      rarity: cell(row, rarityColumn),
      condition: cell(row, conditionColumn),
      quantity: parseQuantity(cell(row, quantityColumn)),
    });
  }
  if (lines.length === 0) return { success: false, error: "noLines" };
  if (lines.length > ORDER_SORT_LINES_MAX) return { success: false, error: "tooManyLines" };
  return { success: true, lines, skipped };
}

export function fillOrderSortLineGames(
  lines: OrderSortParsedLine[],
  gameKeyOfSetName: (setName: string) => string | null,
): OrderSortLine[] {
  const known = lines.map((line) => gameKeyOfSetName(line.setName));
  const previousKnown: (string | null)[] = [];
  known.forEach((gameKey, index) => {
    previousKnown[index] = gameKey ?? previousKnown[index - 1] ?? null;
  });
  const nextKnown: (string | null)[] = [];
  for (let index = known.length - 1; index >= 0; index--) {
    nextKnown[index] = known[index] ?? nextKnown[index + 1] ?? null;
  }
  return lines.map((line, index) => ({
    ...line,
    gameKey: previousKnown[index] ?? nextKnown[index] ?? null,
  }));
}

function sumQuantities(lines: OrderSortLine[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

export function orderSortGameLines(
  lines: OrderSortLine[],
  gameKey: string | null | undefined,
): OrderSortLine[] {
  return gameKey ? lines.filter((line) => line.gameKey == null || line.gameKey === gameKey) : lines;
}

export function orderSortSections(binSet: BinSet | null | undefined): OrderSortSection[] {
  const sections = new Map<string, OrderSortSection>();
  for (const line of orderSortGameLines(binSet?.orderSort?.lines ?? [], binSet?.game?.key)) {
    const section = sections.get(line.condition) ?? {
      condition: line.condition,
      lineCount: 0,
      cardCount: 0,
    };
    section.lineCount++;
    section.cardCount += line.quantity;
    sections.set(line.condition, section);
  }
  return [...sections.values()];
}

export function orderSortSectionLines(binSet: BinSet | null | undefined): OrderSortLine[] {
  const conditions = new Set(binSet?.orderSortConditions ?? []);
  if (conditions.size === 0) return [];
  return orderSortGameLines(binSet?.orderSort?.lines ?? [], binSet?.game?.key).filter((line) =>
    conditions.has(line.condition),
  );
}

export function getOrderSortBins(configs: BinConfig[]): BinConfig[] {
  return configs
    .filter((config) => !config.isCatchAll && !config.isDisabled)
    .sort((a, b) => a.binNumber - b.binNumber);
}

export function splitOrderSortRange(
  lines: OrderSortLine[],
  range: OrderSortLineRange,
  binCount: number,
): OrderSortLineRange[] {
  const lineCount = range.last - range.first + 1;
  const groupCount = Math.min(binCount, lineCount);
  if (groupCount <= 0) return [];
  const total = sumQuantities(lines.slice(range.first, range.last + 1));
  const groups: OrderSortLineRange[] = [];
  let first = range.first;
  let cardsBefore = 0;
  for (let groupIndex = 0; groupIndex < groupCount; groupIndex++) {
    const groupsAfter = groupCount - groupIndex - 1;
    if (groupsAfter === 0) {
      groups.push({ first, last: range.last });
      break;
    }
    const target = (total * (groupIndex + 1)) / groupCount;
    let last = first;
    let cards = cardsBefore + lines[last].quantity;
    while (
      last + 1 <= range.last - groupsAfter &&
      Math.abs(cards + lines[last + 1].quantity - target) <= Math.abs(cards - target)
    ) {
      last++;
      cards += lines[last].quantity;
    }
    groups.push({ first, last });
    cardsBefore = cards;
    first = last + 1;
  }
  return groups;
}

function resolveOrderSortRange(
  lines: OrderSortLine[],
  path: number[],
  binCount: number,
): { path: number[]; range: OrderSortLineRange; parentGroupCount: number | null } {
  let range: OrderSortLineRange = { first: 0, last: lines.length - 1 };
  let parentGroupCount: number | null = null;
  const resolvedPath: number[] = [];
  for (const groupIndex of path.slice(0, ORDER_SORT_PATH_MAX_DEPTH)) {
    const groups = splitOrderSortRange(lines, range, binCount);
    const group = groups[groupIndex];
    if (!group || group.first === group.last) break;
    resolvedPath.push(groupIndex);
    parentGroupCount = groups.length;
    range = group;
  }
  return { path: resolvedPath, range, parentGroupCount };
}

export function getOrderSortPass(
  binSet: BinSet | null | undefined,
  configs: BinConfig[],
): OrderSortPass | null {
  const lines = orderSortSectionLines(binSet);
  const bins = getOrderSortBins(configs);
  if (lines.length === 0 || bins.length < ORDER_SORT_MIN_SORTING_BINS) return null;
  const { path, range, parentGroupCount } = resolveOrderSortRange(
    lines,
    binSet?.orderSortPath ?? [],
    bins.length,
  );
  const rangeLines = lines.slice(range.first, range.last + 1);
  const groups: OrderSortGroup[] = splitOrderSortRange(lines, range, bins.length).map(
    (group, groupIndex) => {
      const groupLines = lines.slice(group.first, group.last + 1);
      return {
        binNumber: bins[groupIndex].binNumber,
        firstPosition: lines[group.first].position,
        lastPosition: lines[group.last].position,
        firstName: lines[group.first].name,
        lastName: lines[group.last].name,
        lineCount: groupLines.length,
        cardCount: sumQuantities(groupLines),
      };
    },
  );
  return {
    path,
    lineCount: rangeLines.length,
    cardCount: sumQuantities(rangeLines),
    firstPosition: lines[range.first].position,
    lastPosition: lines[range.last].position,
    sectionCardCount: sumQuantities(lines),
    groups,
    parentGroupCount,
  };
}

export function nextOrderSortSiblingPath(pass: OrderSortPass): number[] | null {
  if (pass.path.length === 0 || pass.parentGroupCount == null) return null;
  const last = pass.path[pass.path.length - 1];
  return last + 1 < pass.parentGroupCount ? [...pass.path.slice(0, -1), last + 1] : null;
}

export function orderSortPathLabel(path: number[]): string {
  return path.map((groupIndex) => groupIndex + 1).join(".");
}

export function orderSortNameKey(name: string): string {
  const withoutSuffixes = stripNameSuffix(name).replace(ORDER_SORT_NAME_NUMBER_SUFFIX_PATTERN, "");
  const front = withoutSuffixes.split(ORDER_SORT_DOUBLE_FACED_SEPARATOR)[0] ?? withoutSuffixes;
  return front
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function orderSortNumberKey(number: string): string {
  const [beforeSlash] = number.trim().toLowerCase().split("/");
  return (beforeSlash ?? "").replace(/^0+(?=.)/, "");
}

function orderSortSetNameKey(setName: string): string {
  return setName.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function cardText(card: object, key: string): string {
  const value = (card as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

function scoreOrderSortLine(card: object, line: OrderSortLine): number {
  const cardNumber = cardText(card, "collectorNumber");
  const cardSetName = cardText(card, "setName");
  return (
    (cardNumber && orderSortNumberKey(cardNumber) === orderSortNumberKey(line.number)
      ? ORDER_SORT_NUMBER_MATCH_SCORE
      : 0) +
    (cardSetName && orderSortSetNameKey(cardSetName) === orderSortSetNameKey(line.setName)
      ? ORDER_SORT_SET_NAME_MATCH_SCORE
      : 0)
  );
}

class OrderSortMatcher {
  private readonly linesByName = new Map<string, number[]>();
  private readonly used = new Map<number, number>();
  private readonly lines: OrderSortLine[];

  constructor(lines: OrderSortLine[]) {
    this.lines = lines;
    lines.forEach((line, index) => {
      const key = orderSortNameKey(line.name);
      this.linesByName.set(key, [...(this.linesByName.get(key) ?? []), index]);
    });
  }

  candidates(card: object): number[] {
    const name = cardText(card, "name");
    if (!name) return [];
    const named = this.linesByName.get(orderSortNameKey(name)) ?? [];
    const cardNumber = cardText(card, "collectorNumber");
    if (!cardNumber || named.length < 2) return named;
    const numbered = named.filter(
      (index) => orderSortNumberKey(this.lines[index].number) === orderSortNumberKey(cardNumber),
    );
    return numbered.length > 0 ? numbered : named;
  }

  remaining(index: number): number {
    return this.lines[index].quantity - (this.used.get(index) ?? 0);
  }

  bestLine(card: object): { index: number | null; hasCandidates: boolean } {
    const candidates = this.candidates(card);
    let best: number | null = null;
    let bestScore = -1;
    for (const index of candidates) {
      if (this.remaining(index) <= 0) continue;
      const score = scoreOrderSortLine(card, this.lines[index]);
      if (score > bestScore) {
        best = index;
        bestScore = score;
      }
    }
    return { index: best, hasCandidates: candidates.length > 0 };
  }

  take(card: object): number | null {
    const { index } = this.bestLine(card);
    if (index != null) this.used.set(index, (this.used.get(index) ?? 0) + 1);
    return index;
  }

  usedCount(index: number): number {
    return this.used.get(index) ?? 0;
  }
}

function passRangeLines(
  binSet: BinSet | null | undefined,
  pass: OrderSortPass,
): OrderSortLine[] {
  const lines = orderSortSectionLines(binSet);
  const first = lines.findIndex((line) => line.position === pass.firstPosition);
  const last = lines.findIndex((line) => line.position === pass.lastPosition);
  return first === -1 || last === -1 ? [] : lines.slice(first, last + 1);
}

function scannedThisPass(
  binSet: BinSet | null | undefined,
  binContents: ScanRoutingBinContent[],
): ScanRoutingBinContent[] {
  const startedAt = binSet?.orderSortStepStartedAt ?? 0;
  return binContents
    .filter((entry) => entry.scannedAt >= startedAt)
    .sort((a, b) => a.scannedAt - b.scannedAt);
}

function matcherWithScans(
  lines: OrderSortLine[],
  binSet: BinSet | null | undefined,
  binContents: ScanRoutingBinContent[],
): { matcher: OrderSortMatcher; scannedCount: number } {
  const matcher = new OrderSortMatcher(lines);
  let scannedCount = 0;
  for (const entry of scannedThisPass(binSet, binContents)) {
    if (matcher.take(entry.card) != null) scannedCount++;
  }
  return { matcher, scannedCount };
}

export function resolveOrderSortCard(
  card: object,
  binSet: BinSet | null | undefined,
  configs: BinConfig[],
  binContents: ScanRoutingBinContent[],
): OrderSortCardResolution | null {
  const pass = getOrderSortPass(binSet, configs);
  if (!pass) return null;
  const lines = passRangeLines(binSet, pass);
  const { matcher } = matcherWithScans(lines, binSet, binContents);
  const { index, hasCandidates } = matcher.bestLine(card);
  if (index == null) {
    return { kind: "unexpected", reason: hasCandidates ? "allCopiesScanned" : "notOnList" };
  }
  const line = lines[index];
  const group = pass.groups.find(
    (candidate) =>
      line.position >= candidate.firstPosition && line.position <= candidate.lastPosition,
  );
  return group
    ? { kind: "line", line, binNumber: group.binNumber }
    : { kind: "unexpected", reason: "notOnList" };
}

export function getOrderSortProgress(
  binSet: BinSet | null | undefined,
  configs: BinConfig[],
  binContents: ScanRoutingBinContent[],
): OrderSortProgress | null {
  const pass = getOrderSortPass(binSet, configs);
  if (!pass) return null;
  const lines = passRangeLines(binSet, pass);
  const { matcher, scannedCount } = matcherWithScans(lines, binSet, binContents);
  const missingLines: OrderSortMissingLine[] = lines
    .map((line, index) => ({ line, missing: line.quantity - matcher.usedCount(index) }))
    .filter((entry) => entry.missing > 0);
  return {
    scannedCount,
    expectedCount: pass.cardCount,
    missingCount: missingLines.reduce((total, entry) => total + entry.missing, 0),
    missingLines,
  };
}

export function isOrderSortMode(binSet: BinSet | null | undefined): boolean {
  return binSet?.isOrderSortMode === true;
}

export function tracksScanBinContents(
  binSet: BinSet | null | undefined,
  hasMaxCopies: boolean,
): boolean {
  return !!binSet?.isRepackMode || isOrderSortMode(binSet) || hasMaxCopies;
}
