import type { PRIVATE_INVENTORY_ERROR_CODES } from "../constants/private-inventory.constant";

export type PrivateInventoryErrorCode = (typeof PRIVATE_INVENTORY_ERROR_CODES)[number];

export interface PrivateInventoryHolder {
  isPrivate?: boolean;
}

export interface PrivateInventoryMove {
  target: PrivateInventoryHolder | null | undefined;
  sourceLocation?: PrivateInventoryHolder | null;
  sourceCollections: (PrivateInventoryHolder | null | undefined)[];
}
