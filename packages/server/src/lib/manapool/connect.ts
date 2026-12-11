import type { ManapoolConnectResult, ManapoolConnectReturnTarget } from "@magic-vault/shared";
import { MANAPOOL_REQUIRED_SCOPE } from "../constants/manapool";
import type { ManapoolOAuthConfig } from "../interfaces/manapool";
import { takeManapoolAuthorization } from "./authorizations";
import { fetchManapoolAccount, ManapoolRequestError } from "./client";
import { saveManapoolConnection } from "./connection";
import { hasManapoolOrdersScope, startManapoolOrderWebhook } from "./order-sync";
import { exchangeManapoolCode, revokeManapoolRefreshToken } from "./oauth";

export async function completeManapoolAuthorization(
  config: ManapoolOAuthConfig,
  query: { state?: string; code?: string; error?: string },
): Promise<{ result: ManapoolConnectResult; returnTo: ManapoolConnectReturnTarget }> {
  const pending = query.state ? takeManapoolAuthorization(query.state) : null;
  if (!pending) return { result: "expired", returnTo: "web" };
  const returnTo = pending.returnTo;
  if (query.error || !query.code) return { result: query.error === "access_denied" ? "declined" : "unavailable", returnTo };
  try {
    const { scopes, ...tokens } = await exchangeManapoolCode(config, query.code, pending.codeVerifier);
    if (!scopes.includes(MANAPOOL_REQUIRED_SCOPE)) {
      await revokeManapoolRefreshToken(config, tokens.refreshToken);
      return { result: "missingScope", returnTo };
    }
    const account = await fetchManapoolAccount(tokens.accessToken);
    await saveManapoolConnection(pending.orgId, pending.userId, account.username, tokens, scopes);
    if (hasManapoolOrdersScope(scopes.join(" "))) await startManapoolOrderWebhook(pending.orgId);
    return { result: "connected", returnTo };
  } catch (error) {
    if (!(error instanceof ManapoolRequestError)) throw error;
    return { result: error.errorCode === "reconnectNeeded" ? "expired" : "unavailable", returnTo };
  }
}
