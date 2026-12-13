import {
  safeStorefrontReturnPath,
  STOREFRONT_SIGN_IN_CODE_PARAM,
  STOREFRONT_SIGN_IN_RETURN_PARAM,
} from "@magic-vault/shared";
import type { StorefrontSignInCallbackFragment } from "@/lib/interfaces/storefront-sign-in";

export function isPageFramed(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function readStorefrontSignInCallbackFragment(): StorefrontSignInCallbackFragment {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return {
    code: params.get(STOREFRONT_SIGN_IN_CODE_PARAM),
    returnPath: safeStorefrontReturnPath(params.get(STOREFRONT_SIGN_IN_RETURN_PARAM)) ?? "/",
  };
}
