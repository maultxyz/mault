import { STOREFRONT_SIGN_IN_RETURN_PATH_MAX_LENGTH } from "./constants/storefront-auth.constant";
import { normalizeHostname } from "./org-domains";

export function storefrontOriginHostname(origin: string): string | null {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return null;
  }
  const hostname = normalizeHostname(url.hostname);
  if ((url.protocol !== "https:" && url.protocol !== "http:") || !hostname) return null;
  return url.origin === origin && url.hostname === hostname ? hostname : null;
}

export function safeStorefrontReturnPath(value: string | null | undefined): string | null {
  if (!value || value.length > STOREFRONT_SIGN_IN_RETURN_PATH_MAX_LENGTH) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}
