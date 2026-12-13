import { createHash, hkdfSync, randomUUID } from "node:crypto";
import * as jose from "jose";
import {
  STOREFRONT_AUTH_CODE_TTL_SECONDS,
  STOREFRONT_AUTH_TOKEN_TTL_SECONDS,
} from "@magic-vault/shared";
import { registerMapCache } from "./cache-registry";
import {
  STOREFRONT_AUTH_CODE_ISSUER,
  STOREFRONT_AUTH_KEY_INFO,
  STOREFRONT_AUTH_KEY_LENGTH_BYTES,
  STOREFRONT_AUTH_TOKEN_ISSUER,
  STOREFRONT_AUTH_USED_CODES_MAX_ENTRIES,
} from "./constants/storefront-auth";
import { isFeatureEnabled } from "./feature-flags";
import type { SignedStorefrontAuthToken } from "./interfaces/storefront-auth";
import type { Context } from "hono";
import type { RequestTokenVerifier } from "./interfaces/auth";
import { orgSubdomainOrigin, requestHostname, resolveOrgStorefront } from "./org-domains";

const usedCodeExpiries = new Map<string, number>();
registerMapCache("storefrontAuth.usedCodes", usedCodeExpiries, { hasSecretKeys: true });

function storefrontAuthKey(): Uint8Array | null {
  const secret = process.env.IMPERSONATION_SECRET;
  if (!secret) return null;
  return new Uint8Array(
    hkdfSync("sha256", secret, "", STOREFRONT_AUTH_KEY_INFO, STOREFRONT_AUTH_KEY_LENGTH_BYTES),
  );
}

export function isStorefrontAuthConfigured(): boolean {
  return storefrontAuthKey() !== null;
}

export function storefrontOriginFor(hostname: string): string {
  return orgSubdomainOrigin(hostname);
}

export function storefrontAuthCodeChallengeOf(codeVerifier: string): string {
  return createHash("sha256").update(codeVerifier).digest("base64url");
}

export async function findStorefrontSignInOrgId(hostname: string): Promise<string | null> {
  if (!isStorefrontAuthConfigured()) return null;
  const storefront = await resolveOrgStorefront(hostname);
  if (!storefront) return null;
  return isFeatureEnabled("storefrontSignIn", { orgId: storefront.orgId, isStaff: false })
    ? storefront.orgId
    : null;
}

export async function signStorefrontAuthCode(
  userId: string,
  origin: string,
  codeChallenge: string,
): Promise<string> {
  const key = storefrontAuthKey();
  if (!key) throw new Error("IMPERSONATION_SECRET is not configured.");
  return new jose.SignJWT({ cc: codeChallenge })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(STOREFRONT_AUTH_CODE_ISSUER)
    .setAudience(origin)
    .setSubject(userId)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${STOREFRONT_AUTH_CODE_TTL_SECONDS}s`)
    .sign(key);
}

function forgetExpiredUsedCodes(now: number): void {
  for (const [codeId, expiresAt] of usedCodeExpiries) {
    if (expiresAt > now && usedCodeExpiries.size < STOREFRONT_AUTH_USED_CODES_MAX_ENTRIES) return;
    usedCodeExpiries.delete(codeId);
  }
}

function claimCodeOnce(codeId: string, expiresAtSeconds: number): boolean {
  const now = Date.now();
  forgetExpiredUsedCodes(now);
  if (usedCodeExpiries.has(codeId)) return false;
  usedCodeExpiries.set(codeId, expiresAtSeconds * 1000);
  return true;
}

export async function redeemStorefrontAuthCode(
  code: string,
  codeVerifier: string,
  requestOrigin: string,
): Promise<string | null> {
  const key = storefrontAuthKey();
  if (!key) return null;
  let payload: jose.JWTPayload;
  try {
    ({ payload } = await jose.jwtVerify(code, key, {
      issuer: STOREFRONT_AUTH_CODE_ISSUER,
      audience: requestOrigin,
      algorithms: ["HS256"],
    }));
  } catch {
    return null;
  }
  if (!payload.sub || !payload.jti || !payload.exp || typeof payload.cc !== "string") return null;
  if (!claimCodeOnce(payload.jti, payload.exp)) return null;
  if (storefrontAuthCodeChallengeOf(codeVerifier) !== payload.cc) return null;
  return payload.sub;
}

export async function signStorefrontAuthToken(
  userId: string,
  hostname: string,
): Promise<SignedStorefrontAuthToken> {
  const key = storefrontAuthKey();
  if (!key) throw new Error("IMPERSONATION_SECRET is not configured.");
  const expiresAt = new Date(Date.now() + STOREFRONT_AUTH_TOKEN_TTL_SECONDS * 1000);
  const token = await new jose.SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(STOREFRONT_AUTH_TOKEN_ISSUER)
    .setAudience(hostname)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(key);
  return { token, expiresAt };
}

function hasStorefrontAuthIssuer(token: string): boolean {
  try {
    return jose.decodeJwt(token).iss === STOREFRONT_AUTH_TOKEN_ISSUER;
  } catch {
    return false;
  }
}

export function customerTokenVerifier(c: Context, verifyAccountToken: RequestTokenVerifier): RequestTokenVerifier {
  return (token) =>
    hasStorefrontAuthIssuer(token)
      ? verifyStorefrontAuthToken(token, requestHostname(c))
      : verifyAccountToken(token);
}

export async function verifyStorefrontAuthToken(
  token: string,
  requestHostname: string | null,
): Promise<{ sub: string } | null> {
  const key = storefrontAuthKey();
  if (!key || !requestHostname) return null;
  try {
    const { payload } = await jose.jwtVerify(token, key, {
      issuer: STOREFRONT_AUTH_TOKEN_ISSUER,
      audience: requestHostname,
      algorithms: ["HS256"],
    });
    if (!payload.sub) return null;
    return (await findStorefrontSignInOrgId(requestHostname)) ? { sub: payload.sub } : null;
  } catch {
    return null;
  }
}
