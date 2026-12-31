import {
  collectorNumberKey,
  setNameKey,
  setNameKeyWithoutCode,
  type OrderLineInput,
} from "@magic-vault/shared";
import type {
  OrderLineCandidateDemand,
  OrderLineCandidateRequest,
  OrderLineCandidateRow,
  OrderLineProductMatch,
} from "./interfaces/order-line-candidates";
import { ORDER_LINE_CARD_NAME_FACE_SEPARATOR } from "./constants/business";

export function normalizeOrderLineCandidateName(name: string): string {
  return name.trim().toLowerCase();
}

export function orderLineCandidateOverlapKey(normalizedName: string): string {
  return normalizedName.split(ORDER_LINE_CARD_NAME_FACE_SEPARATOR)[0];
}

export function orderLineCandidateLimits(demands: OrderLineCandidateDemand[]): number[] {
  const missingBeforeByOverlapKey = new Map<string, number>();
  return demands.map(({ normalizedName, missing }) => {
    if (missing <= 0) return 0;
    const overlapKey = orderLineCandidateOverlapKey(normalizedName);
    const missingBefore = missingBeforeByOverlapKey.get(overlapKey) ?? 0;
    missingBeforeByOverlapKey.set(overlapKey, missingBefore + missing);
    return missing + missingBefore;
  });
}

export function toOrderLineCandidateRequest(
  line: OrderLineInput,
  lineIndex: number,
  candidateLimit: number,
  productMatch?: OrderLineProductMatch,
): OrderLineCandidateRequest {
  const setCode = line.setCode?.toLowerCase() || null;
  const setName = productMatch || setCode ? null : setNameKey(line.setName) || null;
  const collectorNumber = productMatch ? null : line.collectorNumber?.toLowerCase() || null;
  const isNumberTotalUnchecked = !setCode && !setName && !!collectorNumber?.includes("/");
  return {
    line_index: lineIndex,
    name: normalizeOrderLineCandidateName(line.name),
    set_code: productMatch ? null : setCode,
    set_name: setName,
    set_name_without_code: setName ? setNameKeyWithoutCode(line.setName) : null,
    collector_number: collectorNumber,
    collector_number_key: isNumberTotalUnchecked ? null : collectorNumberKey(collectorNumber),
    condition: line.condition || null,
    cardmarket_condition: line.cardmarketCondition || null,
    is_foil: line.isFoil ?? null,
    language: line.language || null,
    card_keys: productMatch?.cardKeys ?? null,
    candidate_limit: candidateLimit,
  };
}

export function groupOrderLineCandidates(
  rows: OrderLineCandidateRow[],
): Map<number, string[]> {
  const candidatesByLineIndex = new Map<number, string[]>();
  for (const row of rows) {
    const lineIndex = Number(row.line_index);
    const candidates = candidatesByLineIndex.get(lineIndex);
    if (candidates) candidates.push(row.scan_id);
    else candidatesByLineIndex.set(lineIndex, [row.scan_id]);
  }
  return candidatesByLineIndex;
}

export function takeOrderLineCandidates(
  candidates: readonly string[],
  excluded: ReadonlySet<string>,
  missing: number,
): string[] {
  const taken: string[] = [];
  for (const scanId of candidates) {
    if (taken.length >= missing) break;
    if (!excluded.has(scanId)) taken.push(scanId);
  }
  return taken;
}
