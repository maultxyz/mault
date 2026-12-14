import { STOREFRONT_SIGN_IN_CONSENTED_ORIGINS_STORAGE_KEY } from "@/lib/constants/storage-keys";
import { STOREFRONT_SIGN_IN_CONSENTED_ORIGINS_MAX } from "@/lib/constants/storefront-sign-in";

function readConsentedOrigins(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(STOREFRONT_SIGN_IN_CONSENTED_ORIGINS_STORAGE_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((origin): origin is string => typeof origin === "string") : [];
  } catch {
    return [];
  }
}

export function hasConsentedToStorefront(origin: string): boolean {
  return readConsentedOrigins().includes(origin);
}

export function rememberStorefrontConsent(origin: string): void {
  const origins = [origin, ...readConsentedOrigins().filter((stored) => stored !== origin)].slice(
    0,
    STOREFRONT_SIGN_IN_CONSENTED_ORIGINS_MAX,
  );
  try {
    localStorage.setItem(STOREFRONT_SIGN_IN_CONSENTED_ORIGINS_STORAGE_KEY, JSON.stringify(origins));
  } catch {}
}
