import { compareTextInNaturalOrder } from "./natural-text-order";
import type {
  FulfilmentOrderDetail,
  OrderBins,
  OrderBinsError,
  OrderLine,
  OrderLineInput,
  OrderSortPresetBin,
  PickOrderGroup,
  PickWalkEntry,
  PickWalkStop,
  PullSheetEntry,
} from "./interfaces/business.interface";
import type { PickSortGroup } from "./interfaces/pick-import.interface";
import type { PickList, PickListEntryInput } from "./interfaces/pick-list.interface";
import { normalizePickListEntries, pickListNameKey } from "./pick-list";

export function combineOrdersIntoPick(
  orders: { reference: string | null; lines: OrderLineInput[] }[],
): OrderLineInput[] {
  return orders.flatMap((order) =>
    order.lines.map((line) => ({
      ...line,
      orderRef: order.reference?.trim() || line.orderRef || null,
    })),
  );
}

export function orderRefsOf(lines: Pick<OrderLine, "orderRef">[]): string[] {
  const refs: string[] = [];
  for (const line of lines) {
    if (line.orderRef && !refs.includes(line.orderRef)) refs.push(line.orderRef);
  }
  return refs;
}

/**
 * Sorter bin key for an order without order references: the whole order is one
 * implicit group. The empty string can't collide with a real reference because
 * references are trimmed and never empty.
 */
export const IMPLICIT_ORDER_REF = "";

export function orderSortRefsOf(lines: Pick<OrderLine, "orderRef">[]): string[] {
  const refs = orderRefsOf(lines);
  return lines.some((line) => line.orderRef == null) && !refs.includes(IMPLICIT_ORDER_REF)
    ? [...refs, IMPLICIT_ORDER_REF]
    : refs;
}

function orderSortBin(orderBins: OrderBins, orderRef: string | null): number | null {
  return orderBins[orderRef ?? IMPLICIT_ORDER_REF] ?? null;
}

export function pickOrderGroups(
  lines: OrderLine[],
  pullSheet: PullSheetEntry[],
  orderBins: OrderBins,
): PickOrderGroup[] {
  const groups = new Map<string | null, PickOrderGroup>();
  lines.forEach((line, lineIndex) => {
    const orderRef = line.orderRef ?? null;
    const group = groups.get(orderRef) ?? {
      orderRef,
      binNumber: orderSortBin(orderBins, orderRef),
      lineIndexes: [],
      entries: [],
      quantity: 0,
      allocated: 0,
    };
    group.lineIndexes.push(lineIndex);
    group.quantity += line.quantity;
    group.allocated += Math.min(line.allocations.length, line.quantity);
    groups.set(orderRef, group);
  });
  for (const entry of pullSheet) {
    const orderRef = lines[entry.lineIndex]?.orderRef ?? null;
    groups.get(orderRef)?.entries.push(entry);
  }
  const unassigned = groups.get(null);
  groups.delete(null);
  return unassigned ? [...groups.values(), unassigned] : [...groups.values()];
}

export function orderSortCatchAllBin(binCount: number): number {
  return binCount;
}

export function autoAssignOrderBins(
  orderRefs: string[],
  current: OrderBins,
  binCount: number,
): OrderBins {
  const catchAllBin = orderSortCatchAllBin(binCount);
  const kept: OrderBins = {};
  const used = new Set<number>();
  for (const ref of orderRefs) {
    const bin = current[ref];
    if (bin != null && bin >= 1 && bin < catchAllBin && !used.has(bin)) {
      kept[ref] = bin;
      used.add(bin);
    }
  }
  let next = 1;
  for (const ref of orderRefs) {
    if (kept[ref] != null) continue;
    while (used.has(next)) next++;
    if (next >= catchAllBin) break;
    kept[ref] = next;
    used.add(next);
  }
  return kept;
}

export function orderBinsError(
  orderBins: OrderBins,
  binCount: number,
): OrderBinsError | null {
  const bins = Object.values(orderBins);
  if (bins.some((bin) => !Number.isInteger(bin) || bin < 1 || bin > binCount)) {
    return "outOfRange";
  }
  if (bins.includes(orderSortCatchAllBin(binCount))) return "catchAll";
  if (new Set(bins).size !== bins.length) return "duplicate";
  return null;
}

export function hasEveryOrderBin(orderRefs: string[], orderBins: OrderBins): boolean {
  return orderRefs.every((ref) => orderBins[ref] != null);
}

export function orderSortPresetGameKeys(groups: PickOrderGroup[]): string[] {
  const keys: string[] = [];
  for (const group of groups) {
    if (group.binNumber == null) continue;
    for (const entry of group.entries) {
      if (entry.gameKey && !keys.includes(entry.gameKey)) keys.push(entry.gameKey);
    }
  }
  return keys;
}

function buildPickListPresetBins(
  groups: PickOrderGroup[],
  gameKey: string,
  binCount: number,
  includeEntry: (entry: PullSheetEntry) => boolean,
): OrderSortPresetBin[] {
  const entriesByBin = new Map<number, PickListEntryInput[]>();
  for (const group of groups) {
    if (group.binNumber == null) continue;
    const entries = entriesByBin.get(group.binNumber) ?? [];
    for (const entry of group.entries.filter(
      (entry) => entry.gameKey === gameKey && includeEntry(entry),
    )) {
      entries.push({
        name: entry.card.name,
        quantity: 1,
        setCode: entry.card.set,
        collectorNumber: entry.card.collectorNumber,
        isFoil: entry.isFoil,
      });
    }
    entriesByBin.set(group.binNumber, entries);
  }
  const pickListByBin = new Map<number, PickList>();
  for (const [binNumber, rawEntries] of entriesByBin) {
    const entries = normalizePickListEntries(rawEntries).map((entry) => ({
      ...entry,
      found: 0,
    }));
    if (entries.length > 0) {
      pickListByBin.set(binNumber, { mode: "until_found", entries });
    }
  }
  const catchAllBin = orderSortCatchAllBin(binCount);
  return Array.from({ length: binCount }, (_, index) => {
    const binNumber = index + 1;
    return {
      binNumber,
      isCatchAll: binNumber === catchAllBin,
      pickList: pickListByBin.get(binNumber) ?? null,
    };
  });
}

export function buildOrderSortPresetBins(
  groups: PickOrderGroup[],
  gameKey: string,
  binCount: number,
): OrderSortPresetBin[] {
  return buildPickListPresetBins(groups, gameKey, binCount, () => true);
}

export function buildSorterPickPresetBins(
  groups: PickOrderGroup[],
  locationGuid: string,
  gameKey: string,
  binCount: number,
): OrderSortPresetBin[] {
  return buildPickListPresetBins(
    groups,
    gameKey,
    binCount,
    (entry) => entry.locationGuid === locationGuid,
  );
}

export function sorterPickScanIds(
  pullSheet: PullSheetEntry[],
  foundByName: Readonly<Record<string, number>>,
  locationGuid: string,
): { scanIds: string[]; consumedByName: Record<string, number> } {
  const remaining = new Map<string, number>();
  for (const [name, found] of Object.entries(foundByName)) {
    remaining.set(pickListNameKey(name), found);
  }
  const consumed = new Map<string, number>();
  const scanIds: string[] = [];
  for (const entry of pullSheet) {
    if (entry.locationGuid !== locationGuid || entry.picked) continue;
    const key = pickListNameKey(entry.card.name);
    const found = remaining.get(key) ?? 0;
    if (found <= 0) continue;
    scanIds.push(entry.scanId);
    remaining.set(key, found - 1);
    consumed.set(entry.card.name, (consumed.get(entry.card.name) ?? 0) + 1);
  }
  return {
    scanIds,
    consumedByName: Object.fromEntries(consumed),
  };
}

const comparePickText = (left: string | null, right: string | null) =>
  compareTextInNaturalOrder(left ?? "", right ?? "");

export function buildPickWalk(orders: FulfilmentOrderDetail[]): PickWalkEntry[] {
  return orders
    .filter((order) => order.status === "open")
    .flatMap((order) =>
      order.pullSheet.map((entry) => ({
        ...entry,
        orderGuid: order.guid,
        orderName: order.name,
        orderBin: orderSortBin(order.orderBins, entry.orderRef),
      })),
    )
    .sort(
      (left, right) =>
        Number(left.locationName === null) - Number(right.locationName === null) ||
        comparePickText(left.locationName, right.locationName) ||
        (left.locationPosition ?? 0) - (right.locationPosition ?? 0) ||
        comparePickText(left.collectionName, right.collectionName) ||
        (left.binNumber ?? 0) - (right.binNumber ?? 0) ||
        comparePickText(left.card.name, right.card.name),
    );
}

export function pickWalkPileCount(
  entries: Pick<PickWalkEntry, "orderGuid" | "orderRef">[],
): number {
  return new Set(entries.map((entry) => `${entry.orderGuid}|${entry.orderRef ?? ""}`)).size;
}

export function pickWalkStops(entries: PickWalkEntry[]): PickWalkStop[] {
  const stops: PickWalkStop[] = [];
  for (const entry of entries) {
    const stopKey =
      entry.locationName != null
        ? `location:${entry.locationName}`
        : `collection:${entry.collectionGuid}:${entry.binNumber ?? ""}`;
    const last = stops[stops.length - 1];
    if (last?.stopKey === stopKey) {
      last.entries.push(entry);
      continue;
    }
    stops.push({
      stopKey,
      locationName: entry.locationName,
      locationGuid: entry.locationGuid ?? null,
      collectionName: entry.collectionName,
      binNumber: entry.locationName != null ? null : entry.binNumber,
      entries: [entry],
    });
  }
  return stops;
}

export function fullyPickedOrders(
  orders: FulfilmentOrderDetail[],
  pickedScanIds: ReadonlySet<string>,
): FulfilmentOrderDetail[] {
  return orders.filter(
    (order) =>
      order.status === "open" &&
      order.pullSheet.length > 0 &&
      order.pullSheet.every((entry) => pickedScanIds.has(entry.scanId)),
  );
}

export function pickSortGroups(
  entries: PickWalkEntry[],
  orders: FulfilmentOrderDetail[],
  pickedScanIds: ReadonlySet<string>,
): PickSortGroup[] {
  const groups = new Map<string, PickSortGroup>();
  for (const entry of entries) {
    const key = `${entry.orderGuid}|${entry.orderRef ?? ""}`;
    let group = groups.get(key);
    if (!group) {
      const order = orders.find((candidate) => candidate.guid === entry.orderGuid);
      if (!order) continue;
      group = {
        key,
        orderGuid: entry.orderGuid,
        orderName: order.name,
        orderRef: entry.orderRef,
        binNumber: orderSortBin(order.orderBins, entry.orderRef),
        picked: [],
        total: 0,
      };
      groups.set(key, group);
    }
    group.total += 1;
    if (pickedScanIds.has(entry.scanId)) group.picked.push(entry);
  }
  return [...groups.values()];
}

export function pickedScanIdsOf(orders: FulfilmentOrderDetail[]): Set<string> {
  return new Set(
    orders.flatMap((order) => order.pullSheet.filter((entry) => entry.picked).map((entry) => entry.scanId)),
  );
}

export function withOrderPicks(
  order: FulfilmentOrderDetail,
  scanIds: ReadonlySet<string>,
  isPicked: boolean,
): FulfilmentOrderDetail {
  const pullSheet = order.pullSheet.map((entry) =>
    scanIds.has(entry.scanId) ? { ...entry, picked: isPicked } : entry,
  );
  const pickedIds = new Set(pullSheet.filter((entry) => entry.picked).map((entry) => entry.scanId));
  const lines = order.lines.map((line) => ({
    ...line,
    picked: line.allocations.filter((id) => pickedIds.has(id)),
  }));
  return {
    ...order,
    lines,
    pullSheet,
    picked: lines.reduce((sum, line) => sum + line.picked.length, 0),
  };
}
