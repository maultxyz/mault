import { apiPost } from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/api";
import {
  STOREFRONT_AUTH_CODES_API_PATH,
  STOREFRONT_AUTH_SESSIONS_API_PATH,
  type Result,
  type StorefrontAuthCode,
  type StorefrontAuthCodeRequest,
  type StorefrontAuthSession,
  type StorefrontAuthSessionRequest,
} from "@magic-vault/shared";

export async function requestStorefrontAuthCode(request: StorefrontAuthCodeRequest): Promise<string> {
  const result = await apiPost<Result<StorefrontAuthCode>>(`/api${STOREFRONT_AUTH_CODES_API_PATH}`, request);
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data.code;
}

export async function redeemStorefrontAuthCode(
  request: StorefrontAuthSessionRequest,
): Promise<StorefrontAuthSession> {
  const response = await fetch(`${API_BASE}/api${STOREFRONT_AUTH_SESSIONS_API_PATH}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  const result = (await response.json().catch(() => null)) as Result<StorefrontAuthSession> | null;
  if (!response.ok || !result?.success || !result.data) {
    throw new Error(result?.message ?? `API error: ${response.status}`);
  }
  return result.data;
}
