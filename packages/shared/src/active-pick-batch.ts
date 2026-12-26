import { ORDER_PICK_LINK_MAX_ORDERS } from "./constants/business.constant";

export function parseActivePickBatch(stored: string | null): string[] {
  if (!stored) return [];
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((guid): guid is string => typeof guid === "string").slice(0, ORDER_PICK_LINK_MAX_ORDERS);
  } catch {
    return [];
  }
}

export function serializeActivePickBatch(orderGuids: string[]): string {
  return JSON.stringify(orderGuids.slice(0, ORDER_PICK_LINK_MAX_ORDERS));
}
