import {
  isSoldSalesChannel,
  type FulfilmentOrder,
  type SoldSalesChannel,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { isFeatureEnabled } from "./feature-flags";
import { isPlatformStaff, type AppEnv } from "../middleware/auth";

export async function isSalesChannelsEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("salesChannels", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export function toSoldSalesChannel(value: string | null): SoldSalesChannel | null {
  return isSoldSalesChannel(value) ? value : null;
}

export function withSalesChannel<T extends FulfilmentOrder>(order: T, salesChannel: string | null): T {
  return { ...order, salesChannel: toSoldSalesChannel(salesChannel) };
}
