import { createHash, randomBytes } from "node:crypto";
import { CARD_API_USER_AGENT } from "../constants/card-search";
import {
  MANAPOOL_AUTHORIZE_URL,
  MANAPOOL_CALLBACK_PATH,
  MANAPOOL_REQUEST_TIMEOUT_MS,
  MANAPOOL_REVOKE_URL,
  MANAPOOL_SCOPES,
  MANAPOOL_TOKEN_URL,
} from "../constants/manapool";
import { getPublicApiBaseUrl } from "../constants/urls";
import type { ManapoolOAuthConfig, ManapoolTokenResponse, ManapoolTokens } from "../interfaces/manapool";
import { ManapoolRequestError } from "./client";

export function manapoolOAuthConfig(): ManapoolOAuthConfig | null {
  const clientId = process.env.MANAPOOL_CLIENT_ID?.trim();
  const clientSecret = process.env.MANAPOOL_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret, redirectUri: `${getPublicApiBaseUrl()}${MANAPOOL_CALLBACK_PATH}` };
}

export function createPkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = randomBytes(32).toString("base64url");
  return { codeVerifier, codeChallenge: createHash("sha256").update(codeVerifier).digest("base64url") };
}

export function createOAuthState(): string {
  return randomBytes(24).toString("base64url");
}

export function manapoolAuthorizeUrl(config: ManapoolOAuthConfig, state: string, codeChallenge: string): string {
  const query = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: MANAPOOL_SCOPES.join(" "),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });
  return `${MANAPOOL_AUTHORIZE_URL}?${query.toString()}`;
}

function clientAuthorization(config: ManapoolOAuthConfig): string {
  return `Basic ${Buffer.from(`${encodeURIComponent(config.clientId)}:${encodeURIComponent(config.clientSecret)}`).toString("base64")}`;
}

async function postToAuthServer(config: ManapoolOAuthConfig, url: string, form: Record<string, string>): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: {
      "User-Agent": CARD_API_USER_AGENT,
      Accept: "application/json",
      Authorization: clientAuthorization(config),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(form).toString(),
    redirect: "error",
    signal: AbortSignal.timeout(MANAPOOL_REQUEST_TIMEOUT_MS),
  }).catch(() => {
    throw new ManapoolRequestError("unavailable");
  });
}

async function requestTokens(
  config: ManapoolOAuthConfig,
  form: Record<string, string>,
): Promise<ManapoolTokens & { scopes: string[] }> {
  const response = await postToAuthServer(config, MANAPOOL_TOKEN_URL, form);
  const body = (await response.json().catch(() => null)) as (ManapoolTokenResponse & { error?: string }) | null;
  if (!response.ok || !body?.access_token || !body.refresh_token) {
    if (body?.error === "invalid_grant") throw new ManapoolRequestError("reconnectNeeded");
    throw new ManapoolRequestError(response.status === 429 ? "rateLimited" : "unavailable");
  }
  return {
    accessToken: body.access_token,
    accessTokenExpiresAt: new Date(Date.now() + body.expires_in * 1000),
    refreshToken: body.refresh_token,
    scopes: (body.scope ?? "").split(" ").filter(Boolean),
  };
}

export function exchangeManapoolCode(config: ManapoolOAuthConfig, code: string, codeVerifier: string) {
  return requestTokens(config, {
    grant_type: "authorization_code",
    code,
    redirect_uri: config.redirectUri,
    code_verifier: codeVerifier,
  });
}

export function refreshManapoolTokens(config: ManapoolOAuthConfig, refreshToken: string) {
  return requestTokens(config, { grant_type: "refresh_token", refresh_token: refreshToken });
}

export async function revokeManapoolRefreshToken(config: ManapoolOAuthConfig, refreshToken: string): Promise<void> {
  await postToAuthServer(config, MANAPOOL_REVOKE_URL, {
    token: refreshToken,
    token_type_hint: "refresh_token",
  }).catch(() => null);
}
