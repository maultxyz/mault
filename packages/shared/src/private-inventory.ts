import { PRIVATE_INVENTORY_ERROR_CODES } from "./constants/private-inventory.constant";
import type { ResolvedFeatureFlags } from "./interfaces/feature-flags.interface";
import type {
  PrivateInventoryErrorCode,
  PrivateInventoryMove,
} from "./interfaces/private-inventory.interface";

export function canMarkPrivateInventory(
  hasBusinessTools: boolean,
  featureFlags: Partial<ResolvedFeatureFlags> | null | undefined,
): boolean {
  return hasBusinessTools && featureFlags?.privateInventory === true;
}

export function privateInventoryErrorCode(errorCode: string | undefined): PrivateInventoryErrorCode | null {
  return PRIVATE_INVENTORY_ERROR_CODES.find((code) => code === errorCode) ?? null;
}

export function movesCardsOutOfBusiness({
  target,
  sourceLocation,
  sourceCollections,
}: PrivateInventoryMove): boolean {
  if (target?.isPrivate !== true || sourceLocation?.isPrivate === true) return false;
  return !(sourceCollections.length > 0 && sourceCollections.every((collection) => collection?.isPrivate === true));
}
