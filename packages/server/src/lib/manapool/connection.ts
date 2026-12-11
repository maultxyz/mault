import {
  MANAPOOL_ERROR_CODES,
  type ManapoolConnectionStatus,
  type ManapoolErrorCode,
} from "@magic-vault/shared";
import { eq, lt, sql } from "drizzle-orm";
import { db } from "../../db";
import { manapoolConnections } from "../../db/schema";
import {
  MANAPOOL_ACCESS_TOKEN_REFRESH_MARGIN_MS,
  MANAPOOL_IDLE_REFRESH_AFTER_DAYS,
  MANAPOOL_ORDERS_SCOPE,
} from "../constants/manapool";
import type { ManapoolOAuthConfig, ManapoolTokens } from "../interfaces/manapool";
import { ManapoolRequestError } from "./client";
import { manapoolOAuthConfig, refreshManapoolTokens, revokeManapoolRefreshToken } from "./oauth";

const refreshesInFlight = new Map<string, Promise<string>>();

function toErrorCode(value: string | null): ManapoolErrorCode | null {
  return (MANAPOOL_ERROR_CODES as readonly string[]).includes(value ?? "") ? (value as ManapoolErrorCode) : null;
}

export async function loadManapoolConnectionStatus(
  orgId: string,
  canManage: boolean,
): Promise<ManapoolConnectionStatus> {
  const [row] = await db
    .select()
    .from(manapoolConnections)
    .where(eq(manapoolConnections.orgId, orgId))
    .limit(1);
  return {
    isConfigured: manapoolOAuthConfig() !== null,
    connection: row
      ? {
          username: row.username,
          connectedAt: row.connectedAt.toISOString(),
          lastUploadedAt: row.lastUploadedAt?.toISOString() ?? null,
          lastErrorCode: toErrorCode(row.lastErrorCode),
          uploadedCopyCount: row.uploadedCopyCount,
          canImportOrders: row.scopes.split(" ").includes(MANAPOOL_ORDERS_SCOPE),
          receivesNewOrders: row.orderWebhookId !== null,
          lastOrderImportedAt: row.lastOrderImportedAt?.toISOString() ?? null,
          importedOrderCount: row.importedOrderCount,
        }
      : null,
    canManage,
  };
}

export async function saveManapoolConnection(
  orgId: string,
  userId: string,
  username: string,
  tokens: ManapoolTokens,
  scopes: string[],
): Promise<void> {
  const now = new Date();
  const values = {
    username,
    ...tokens,
    scopes: scopes.join(" "),
    tokensRefreshedAt: now,
    connectedBy: userId,
    connectedAt: now,
    lastErrorCode: null,
  };
  await db
    .insert(manapoolConnections)
    .values({ orgId, ...values })
    .onConflictDoUpdate({ target: manapoolConnections.orgId, set: values });
}

async function refreshConnectionTokens(config: ManapoolOAuthConfig, orgId: string): Promise<string> {
  const [row] = await db
    .select({ refreshToken: manapoolConnections.refreshToken })
    .from(manapoolConnections)
    .where(eq(manapoolConnections.orgId, orgId))
    .limit(1);
  if (!row) throw new ManapoolRequestError("reconnectNeeded");
  try {
    const refreshed = await refreshManapoolTokens(config, row.refreshToken);
    await db
      .update(manapoolConnections)
      .set({
        accessToken: refreshed.accessToken,
        accessTokenExpiresAt: refreshed.accessTokenExpiresAt,
        refreshToken: refreshed.refreshToken,
        tokensRefreshedAt: new Date(),
      })
      .where(eq(manapoolConnections.orgId, orgId));
    return refreshed.accessToken;
  } catch (error) {
    if (error instanceof ManapoolRequestError && error.errorCode === "reconnectNeeded") {
      await recordManapoolError(orgId, "reconnectNeeded");
    }
    throw error;
  }
}

function refreshOnce(config: ManapoolOAuthConfig, orgId: string): Promise<string> {
  const inFlight = refreshesInFlight.get(orgId);
  if (inFlight) return inFlight;
  const refresh = refreshConnectionTokens(config, orgId).finally(() => refreshesInFlight.delete(orgId));
  refreshesInFlight.set(orgId, refresh);
  return refresh;
}

export async function withManapoolAccessToken<T>(orgId: string, run: (accessToken: string) => Promise<T>): Promise<T> {
  const config = manapoolOAuthConfig();
  if (!config) throw new ManapoolRequestError("unavailable");
  const [row] = await db
    .select({ accessToken: manapoolConnections.accessToken, expiresAt: manapoolConnections.accessTokenExpiresAt })
    .from(manapoolConnections)
    .where(eq(manapoolConnections.orgId, orgId))
    .limit(1);
  if (!row) throw new ManapoolRequestError("reconnectNeeded");
  const isFresh = row.expiresAt.getTime() - MANAPOOL_ACCESS_TOKEN_REFRESH_MARGIN_MS > Date.now();
  const accessToken = isFresh ? row.accessToken : await refreshOnce(config, orgId);
  try {
    return await run(accessToken);
  } catch (error) {
    if (!(error instanceof ManapoolRequestError) || !error.needsFreshAccessToken) throw error;
    return run(await refreshOnce(config, orgId));
  }
}

export async function refreshIdleManapoolConnections(): Promise<{ refreshed: number; failed: number }> {
  const config = manapoolOAuthConfig();
  if (!config) return { refreshed: 0, failed: 0 };
  const idleSince = new Date(Date.now() - MANAPOOL_IDLE_REFRESH_AFTER_DAYS * 24 * 60 * 60 * 1000);
  const idle = await db
    .select({ orgId: manapoolConnections.orgId })
    .from(manapoolConnections)
    .where(lt(manapoolConnections.tokensRefreshedAt, idleSince));
  let refreshed = 0;
  let failed = 0;
  for (const { orgId } of idle) {
    const succeeded = await refreshOnce(config, orgId).then(
      () => true,
      () => false,
    );
    if (succeeded) refreshed += 1;
    else failed += 1;
  }
  return { refreshed, failed };
}

export async function disconnectManapool(orgId: string): Promise<void> {
  const [row] = await db
    .delete(manapoolConnections)
    .where(eq(manapoolConnections.orgId, orgId))
    .returning({ refreshToken: manapoolConnections.refreshToken });
  const config = manapoolOAuthConfig();
  if (row && config) await revokeManapoolRefreshToken(config, row.refreshToken);
}

export async function recordManapoolError(orgId: string, errorCode: ManapoolErrorCode): Promise<void> {
  await db
    .update(manapoolConnections)
    .set({ lastErrorCode: errorCode })
    .where(eq(manapoolConnections.orgId, orgId));
}

export async function recordManapoolUpload(
  orgId: string,
  uploadedCopyCount: number,
  errorCode: ManapoolErrorCode | null,
): Promise<void> {
  await db
    .update(manapoolConnections)
    .set({
      lastErrorCode: errorCode,
      uploadedCopyCount: sql`${manapoolConnections.uploadedCopyCount} + ${uploadedCopyCount}`,
      ...(uploadedCopyCount > 0 ? { lastUploadedAt: new Date() } : {}),
    })
    .where(eq(manapoolConnections.orgId, orgId));
}

export async function hasManapoolConnection(orgId: string): Promise<boolean> {
  const [row] = await db
    .select({ orgId: manapoolConnections.orgId })
    .from(manapoolConnections)
    .where(eq(manapoolConnections.orgId, orgId))
    .limit(1);
  return !!row;
}
