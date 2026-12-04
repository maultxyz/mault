import { eq } from "drizzle-orm";
import { authProvider } from "../auth";
import { db } from "../db";
import { orgBilling } from "../db/schema";
import { MEMBER_SEAT_CACHE_MAX_ENTRIES } from "./constants/member-seat-limit";
import { MEMBER_SEAT_CACHE_TTL_MS } from "./constants/timing";
import type { OrgMemberSeats } from "./interfaces/member-seat-limit";
import { createKeyedCache } from "./keyed-cache";
import { invalidateOrgReadCaches } from "./org-read-cache";
import { planLimit } from "./plan-config";
import { currentPreviewPlan } from "./plan-preview";
import { isBillingEnabled } from "./stripe";

const seatCache = createKeyedCache<OrgMemberSeats>(
  "org.memberSeats",
  MEMBER_SEAT_CACHE_TTL_MS,
  MEMBER_SEAT_CACHE_MAX_ENTRIES,
  { staleWhileRefreshingMs: MEMBER_SEAT_CACHE_TTL_MS },
);
const seatGenerationByOrgId = new Map<string, number>();

export function memberLimitForPlan(plan: string | undefined): number | null {
  return planLimit(plan, "membersPerOrg");
}

async function readSeats(orgId: string): Promise<OrgMemberSeats> {
  const billing = await db.query.orgBilling.findFirst({
    where: eq(orgBilling.orgId, orgId),
    columns: { plan: true },
  });
  const seatedUserIds = await authProvider.listOrgMemberUserIdsBySeat(orgId);
  return { plan: billing?.plan ?? "free", seatedUserIds };
}

export function loadMemberSeats(orgId: string): Promise<OrgMemberSeats> {
  const generation = seatGenerationByOrgId.get(orgId) ?? 0;
  return seatCache.get(`${orgId}\u0000${generation}`, () => readSeats(orgId));
}

export function invalidateMemberSeats(orgId: string): void {
  seatGenerationByOrgId.set(orgId, (seatGenerationByOrgId.get(orgId) ?? 0) + 1);
  invalidateOrgReadCaches(orgId);
}

export async function findMemberSeatOverflow(
  orgId: string,
  userId: string,
  role: string,
): Promise<number | null> {
  if (role === "owner") return null;
  if (!isBillingEnabled() && !currentPreviewPlan()) return null;
  const { plan, seatedUserIds } = await loadMemberSeats(orgId);
  const limit = memberLimitForPlan(plan);
  if (limit == null) return null;
  const seat = seatedUserIds.indexOf(userId);
  if (seat === -1 || seat < Math.max(limit, 1)) return null;
  return limit;
}

export function memberSeatLimitMessage(limit: number): string {
  return `This organization's plan allows ${limit} member${limit === 1 ? "" : "s"}. Ask the owner to change the plan or remove members.`;
}
