import type { MarketplaceKey } from "@magic-vault/shared";
import { hasManapoolConnection } from "../manapool/connection";

export const MARKETPLACE_LINK_CHECKS: Partial<Record<MarketplaceKey, (orgId: string) => Promise<boolean>>> = {
  manapool: hasManapoolConnection,
};
