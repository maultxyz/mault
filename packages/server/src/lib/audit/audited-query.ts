import type { Context } from "hono";
import { apiKeyQuery, authQuery } from "../../db";
import type { AppEnv } from "../../middleware/auth";
import { SERVER_SCAN_ACTOR } from "../constants/scan-actor";
import type { ApiKeyEnv } from "../interfaces/api-keys";
import type { AuditActor, AuditedTransactionCallback } from "../interfaces/audit";
import { apiKeyAuditRecorder, createAuditRecorder } from "./audit-log";

export function requestAuditActor(c: Context<AppEnv>): AuditActor {
  if (c.env?.[SERVER_SCAN_ACTOR]?.piHostGuid)
    return {
      orgId: c.get("orgId"),
      actorKind: "piHost",
      actorUserId: null,
      impersonatedByUserId: null,
      apiKeyGuid: null,
    };
  const userId = c.get("userId") ?? null;
  return {
    orgId: c.get("orgId"),
    actorKind: userId ? "user" : "automatic",
    actorUserId: userId,
    impersonatedByUserId: c.get("impersonatedBy") ?? null,
    apiKeyGuid: null,
  };
}

export function auditedQuery<T>(
  c: Context<AppEnv>,
  callback: AuditedTransactionCallback<T>,
  transactionSettings: Readonly<Record<string, string>> = {},
): Promise<T> {
  const actor = requestAuditActor(c);
  return authQuery(
    c.get("jwtClaims"),
    (tx) => callback(tx, createAuditRecorder(tx, actor)),
    transactionSettings,
  );
}

export function auditedApiKeyQuery<T>(
  c: Context<ApiKeyEnv>,
  callback: AuditedTransactionCallback<T>,
): Promise<T> {
  const orgId = c.get("orgId");
  const apiKeyGuid = c.get("apiKeyGuid");
  return apiKeyQuery(orgId, (tx) => callback(tx, apiKeyAuditRecorder(tx, orgId, apiKeyGuid)));
}
