import { STOREFRONT_SIGN_IN_VERIFIER_STORAGE_KEY } from "@/lib/constants/storage-keys";
import { STOREFRONT_SIGN_IN_VERIFIER_BYTES } from "@/lib/constants/storefront-sign-in";

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function canStartStorefrontSignIn(): boolean {
  return typeof crypto !== "undefined" && !!crypto.subtle && !!crypto.getRandomValues;
}

export async function createStorefrontSignInChallenge(): Promise<string> {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(STOREFRONT_SIGN_IN_VERIFIER_BYTES)));
  sessionStorage.setItem(STOREFRONT_SIGN_IN_VERIFIER_STORAGE_KEY, verifier);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

export function takeStorefrontSignInVerifier(): string | null {
  try {
    const verifier = sessionStorage.getItem(STOREFRONT_SIGN_IN_VERIFIER_STORAGE_KEY);
    sessionStorage.removeItem(STOREFRONT_SIGN_IN_VERIFIER_STORAGE_KEY);
    return verifier;
  } catch {
    return null;
  }
}
