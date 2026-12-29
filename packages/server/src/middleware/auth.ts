import { SERVER_SCAN_ACTOR } from "../lib/constants/scan-actor";
import { INHERITED_AUTH } from "../lib/constants/inherited-auth";
import type { InheritedAuthBindings } from "../lib/interfaces/inherited-auth";
import type { ServerScanBindings } from "../lib/interfaces/scan-actor";
import { timingSafeEqual } from "node:crypto";
import { createMiddleware } from "hono/factory";
import * as jose from "jose";
import { authProvider } from "../auth";
import {
  ACCOUNT_CHANGES_BLOCKED_WHILE_IMPERSONATING_MESSAGE,
  IMPERSONATION_ISSUER,
  IMPERSONATION_TTL_SECONDS,
  IMPERSONATION_VIEW_ONLY_MESSAGE,
  SCANNING_BLOCKED_WHILE_IMPERSONATING_MESSAGE,
} from "../lib/constants/auth";
import { findOpenImpersonationSession } from "../lib/impersonation-sessions";
import {
  AUTH_LOOKUP_CACHE_MAX_ENTRIES,
  AUTH_LOOKUP_CACHE_TTL_MS,
} from "../lib/constants/timing";
import { cachedDisplayName } from "../lib/display-name-cache";
import { createKeyedCache } from "../lib/keyed-cache";
import {
  invalidateOrgCardReadCaches,
  invalidateOrgReadCaches,
  isMutatingRequestMethod,
} from "../lib/org-read-cache";
import { parsePreviewPlan, planPreviewStorage } from "../lib/plan-preview";
import { findOrgAccessLock } from "../lib/org-access-lock";
import { isRequestAllowedWhileViewOnly } from "../lib/view-only-impersonation";
import { purgeDeletedItemsSoonWhenDeletesArePermanent } from "../lib/permanent-deletes";
import {
  IMPERSONATION_VIEW_ONLY_ERROR_CODE,
  ORG_ACCESS_LOCK_HTTP_STATUS,
  PLAN_PREVIEW_HEADER,
  PLAN_PREVIEW_ROLE,
  PLATFORM_STAFF_ROLES,
  type OrgRole,
} from "@magic-vault/shared";
import type { ImpersonationPayload, LiveImpersonation } from "../lib/interfaces/auth";

export type AppVariables = {
  jwtClaims: string;
  userId: string;
  userRole: string;
  orgId: string;
  orgRole: OrgRole;
  impersonatedBy: string | null;
  skipsOrgReadCacheInvalidation: boolean;
  invalidatesOnlyOrgCardReadCaches: boolean;
};
export type AppEnv = { Variables: AppVariables; Bindings: ServerScanBindings & InheritedAuthBindings };

const userRoleCache = createKeyedCache<string>(
  "auth.userRole",
  AUTH_LOOKUP_CACHE_TTL_MS,
  AUTH_LOOKUP_CACHE_MAX_ENTRIES,
  { staleWhileRefreshingMs: AUTH_LOOKUP_CACHE_TTL_MS },
);
const orgMembershipCache = createKeyedCache<{ role: OrgRole } | null>(
  "auth.orgMembership",
  AUTH_LOOKUP_CACHE_TTL_MS,
  AUTH_LOOKUP_CACHE_MAX_ENTRIES,
  { staleWhileRefreshingMs: AUTH_LOOKUP_CACHE_TTL_MS },
);

export async function verifyToken(
  token: string,
): Promise<{ sub: string } | null> {
  return authProvider.verifyToken(token);
}

function impersonationSecret(): Uint8Array {
  const secret = process.env.IMPERSONATION_SECRET;
  if (!secret) {
    throw new Error("IMPERSONATION_SECRET is not configured.");
  }
  return new TextEncoder().encode(secret);
}

export async function signImpersonationToken(
  adminUserId: string,
  targetUserId: string,
  sessionGuid: string,
): Promise<{ token: string; expiresAt: Date }> {
  const expiresAt = new Date(Date.now() + IMPERSONATION_TTL_SECONDS * 1000);
  const token = await new jose.SignJWT({ act: { sub: adminUserId } })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(IMPERSONATION_ISSUER)
    .setSubject(targetUserId)
    .setJti(sessionGuid)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(impersonationSecret());
  return { token, expiresAt };
}

function hasImpersonationIssuer(token: string): boolean {
  try {
    return jose.decodeJwt(token).iss === IMPERSONATION_ISSUER;
  } catch {
    return false;
  }
}

async function verifyImpersonationToken(
  token: string,
): Promise<LiveImpersonation | null> {
  if (!hasImpersonationIssuer(token)) return null;
  const payload = await readImpersonationToken(token);
  const actorUserId = payload?.act?.sub;
  if (!payload?.sub || !payload.jti || !actorUserId) return null;
  const session = await findOpenImpersonationSession(payload.jti);
  if (session?.adminUserId !== actorUserId || session.targetUserId !== payload.sub) return null;
  if (!(await isPlatformStaff(actorUserId))) return null;
  return { payload, allowsEdits: session.allowsEdits === true };
}

async function readImpersonationToken(
  token: string,
): Promise<ImpersonationPayload | null> {
  try {
    const { payload } = await jose.jwtVerify(token, impersonationSecret(), {
      issuer: IMPERSONATION_ISSUER,
    });
    return payload as ImpersonationPayload;
  } catch {
    return null;
  }
}

export async function getUserRole(userId: string): Promise<string> {
  return userRoleCache.get(userId, () => authProvider.getUserRole(userId));
}

export async function isPlatformStaff(userId: string): Promise<boolean> {
  return isStaffRole(await getUserRole(userId));
}

export async function getUserContact(
  userId: string,
): Promise<{ name: string | null; email: string | null }> {
  return authProvider.getUserContact(userId);
}

export async function verifyRequestToken(
  token: string,
): Promise<{ sub: string } | null> {
  const impersonation = await verifyImpersonationToken(token);
  if (impersonation) return { sub: impersonation.payload.sub };
  return verifyToken(token);
}

export async function verifyHardwareClientToken(
  token: string,
): Promise<{ sub: string } | null> {
  if (await verifyImpersonationToken(token)) return null;
  return verifyToken(token);
}

export const rejectAccountChangesWhileImpersonating = createMiddleware<AppEnv>(
  async (c, next) => {
    if (c.get("impersonatedBy") !== null) {
      return c.json(
        { success: false, message: ACCOUNT_CHANGES_BLOCKED_WHILE_IMPERSONATING_MESSAGE },
        409,
      );
    }
    await next();
  },
);

export const rejectWhileImpersonating = createMiddleware<AppEnv>(
  async (c, next) => {
    if (c.get("impersonatedBy") !== null) {
      return c.json(
        {
          success: false,
          message: SCANNING_BLOCKED_WHILE_IMPERSONATING_MESSAGE,
        },
        409,
      );
    }
    await next();
  },
);

export function findOrgMembership(
  userId: string,
  orgId: string,
): Promise<{ role: OrgRole } | null> {
  return orgMembershipCache.get(`${userId}:${orgId}`, () =>
    authProvider.resolveOrgMembership(userId, orgId),
  );
}

function startOrgMembershipLookup(userId: string, orgId: string | undefined): void {
  if (!orgId) return;
  findOrgMembership(userId, orgId).catch(() => undefined);
}

export async function getUserDisplayName(userId: string): Promise<string> {
  return cachedDisplayName(userId, (id) => authProvider.getUserDisplayName(id));
}

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const inherited = c.env?.[INHERITED_AUTH];
  if (inherited) {
    c.set("jwtClaims", inherited.jwtClaims);
    c.set("userId", inherited.userId);
    c.set("userRole", inherited.userRole);
    c.set("orgId", inherited.orgId);
    c.set("orgRole", inherited.orgRole);
    c.set("impersonatedBy", inherited.impersonatedBy);
    await next();
    return;
  }
  const actor = c.env?.[SERVER_SCAN_ACTOR];
  const authHeader = c.req.header("Authorization");
  if (
    (actor && c.req.header("X-Org-Id") !== actor.orgId) ||
    (!actor && !authHeader?.startsWith("Bearer "))
  ) {
    return c.json({ success: false, message: "Unauthorized" }, 401);
  }
  const token = authHeader?.slice(7) ?? "";

  const liveImpersonation = actor ? null : await verifyImpersonationToken(token);
  if (liveImpersonation) {
    const { payload: impersonation, allowsEdits } = liveImpersonation;
    if (!allowsEdits && !isRequestAllowedWhileViewOnly(c.req.method, c.req.path)) {
      return c.json(
        {
          success: false,
          errorCode: IMPERSONATION_VIEW_ONLY_ERROR_CODE,
          message: IMPERSONATION_VIEW_ONLY_MESSAGE,
        },
        409,
      );
    }
    startOrgMembershipLookup(impersonation.sub, c.req.header("X-Org-Id"));
    const role = await getUserRole(impersonation.sub);
    c.set(
      "jwtClaims",
      JSON.stringify({ sub: impersonation.sub, role: "authenticated" }),
    );
    c.set("userId", impersonation.sub);
    c.set("userRole", role);
    c.set("impersonatedBy", impersonation.act?.sub ?? null);
    await next();
    return;
  }

  const payload = actor ? { sub: actor.userId } : await verifyToken(token);
  if (!payload?.sub)
    return c.json({ success: false, message: "Unauthorized" }, 401);
  startOrgMembershipLookup(payload.sub, c.req.header("X-Org-Id"));
  const role = await getUserRole(payload.sub);
  c.set(
    "jwtClaims",
    JSON.stringify({ sub: payload.sub, role: "authenticated" }),
  );
  c.set("userId", payload.sub);
  c.set("userRole", role);
  c.set("impersonatedBy", null);
  const previewPlan =
    role === PLAN_PREVIEW_ROLE
      ? parsePreviewPlan(c.req.header(PLAN_PREVIEW_HEADER))
      : null;
  if (previewPlan) {
    await planPreviewStorage.run(previewPlan, () => next());
    return;
  }
  await next();
});

function isStaffRole(role: string): boolean {
  const staffRoles: readonly string[] = PLATFORM_STAFF_ROLES;
  return staffRoles.includes(role);
}

function createRequireOrg({
  allowsOrganizationMembershipLock,
}: {
  allowsOrganizationMembershipLock: boolean;
}) {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (c.env?.[INHERITED_AUTH] && !isMutatingRequestMethod(c.req.method)) {
      await next();
      return;
    }
    const orgId = c.req.header("X-Org-Id");
    if (!orgId) {
      return c.json(
        { success: false, message: "Organization context required." },
        400,
      );
    }

    const userId = c.get("userId");
    const member = await findOrgMembership(userId, orgId);

    if (!member) {
      return c.json(
        { success: false, message: "Organization not found or access denied." },
        403,
      );
    }

    const accessLock = await findOrgAccessLock({
      orgId,
      userId,
      orgRole: member.role,
      isStaff: isStaffRole(c.get("userRole")),
      allowsOrganizationMembershipLock,
    });
    if (accessLock) return c.json(accessLock, ORG_ACCESS_LOCK_HTTP_STATUS);

    c.set("orgId", orgId);
    c.set("orgRole", member.role);
    c.set(
      "jwtClaims",
      JSON.stringify({ sub: userId, role: "authenticated", org_id: orgId }),
    );
    try {
      await next();
    } finally {
      if (
        requestInvalidatesOrgReadCaches(
          c.req.method,
          c.get("skipsOrgReadCacheInvalidation") === true,
        )
      ) {
        if (c.get("invalidatesOnlyOrgCardReadCaches") === true) {
          invalidateOrgCardReadCaches(orgId);
        } else {
          invalidateOrgReadCaches(orgId);
          purgeDeletedItemsSoonWhenDeletesArePermanent();
        }
      }
    }
  });
}

export const requireOrg = createRequireOrg({
  allowsOrganizationMembershipLock: false,
});

export const requireOrgWhileMembershipLocked = createRequireOrg({
  allowsOrganizationMembershipLock: true,
});

export function requestInvalidatesOrgReadCaches(
  method: string,
  skipsOrgReadCacheInvalidation: boolean,
): boolean {
  return isMutatingRequestMethod(method) && !skipsOrgReadCacheInvalidation;
}

export const markRequestAsReadOnly = createMiddleware<AppEnv>(
  async (c, next) => {
    c.set("skipsOrgReadCacheInvalidation", true);
    await next();
  },
);

export const markRequestAsCardWrite = createMiddleware<AppEnv>(
  async (c, next) => {
    c.set("invalidatesOnlyOrgCardReadCaches", true);
    await next();
  },
);

export function requireRole(...roles: string[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (!roles.includes(c.get("userRole"))) {
      return c.json({ success: false, message: "Forbidden" }, 403);
    }
    await next();
  });
}

export function requireOrgRole(...roles: OrgRole[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (!roles.includes(c.get("orgRole"))) {
      return c.json(
        { success: false, message: "Insufficient organization permissions." },
        403,
      );
    }
    await next();
  });
}

function secretHeaderMatches(
  expectedSecret: string | undefined,
  providedSecret: string | undefined,
): boolean {
  const expected = Buffer.from(expectedSecret ?? "");
  const provided = Buffer.from(providedSecret ?? "");
  return (
    expected.length > 0 &&
    provided.length === expected.length &&
    timingSafeEqual(provided, expected)
  );
}

export const requireBotSecret = createMiddleware<AppEnv>(async (c, next) => {
  if (
    !secretHeaderMatches(process.env.BOT_API_SECRET, c.req.header("X-Bot-Secret"))
  ) {
    return c.json({ success: false, message: "Unauthorized" }, 401);
  }
  await next();
});

export const requireDeployKey = createMiddleware<AppEnv>(async (c, next) => {
  if (
    !secretHeaderMatches(process.env.DEPLOY_API_KEY, c.req.header("X-Deploy-Key"))
  ) {
    return c.json({ success: false, message: "Unauthorized" }, 401);
  }
  await next();
});
