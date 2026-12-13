import { orgStorefrontQueryOptions } from "@/features/org-profile/api/org-storefront";
import {
  canStartStorefrontSignIn,
  createStorefrontSignInChallenge,
} from "@/features/storefront-sign-in/lib/storefront-sign-in-pkce";
import { signInPathReturningTo } from "@/lib/auth-redirect";
import { IS_ORG_STOREFRONT_HOST, ORG_DOMAINS_APP_ORIGIN } from "@/lib/constants/org-domains";
import { publicQueryClient } from "@/lib/query-client";
import {
  normalizeHostname,
  orgProfilePath,
  safeStorefrontReturnPath,
  SHOP_CATALOG_PATH_PREFIX,
  STOREFRONT_SIGN_IN_CHALLENGE_PARAM,
  STOREFRONT_SIGN_IN_ORIGIN_PARAM,
  STOREFRONT_SIGN_IN_PATH,
  STOREFRONT_SIGN_IN_RETURN_PARAM,
  type OrgStorefrontHost,
} from "@magic-vault/shared";

function appPathFor(returnPath: string, storefront: OrgStorefrontHost | null): string {
  const [pathname, search = ""] = returnPath.split(/(?=\?)/);
  if (pathname !== "/") return returnPath;
  if (storefront?.shopCatalogGuid) return `${SHOP_CATALOG_PATH_PREFIX}/${storefront.shopCatalogGuid}${search}`;
  if (storefront?.handle) return `${orgProfilePath(storefront.handle)}${search}`;
  return returnPath;
}

async function loadStorefront(): Promise<OrgStorefrontHost | null> {
  return publicQueryClient
    .fetchQuery(orgStorefrontQueryOptions(normalizeHostname(window.location.hostname)))
    .catch(() => null);
}

export async function openPublicSignIn(
  returnPath: string,
  navigateInApp: (path: string) => void,
): Promise<void> {
  if (!IS_ORG_STOREFRONT_HOST || !ORG_DOMAINS_APP_ORIGIN) {
    navigateInApp(signInPathReturningTo(returnPath));
    return;
  }
  const storefront = await loadStorefront();
  if (!storefront?.supportsSignIn || !canStartStorefrontSignIn()) {
    window.location.assign(
      `${ORG_DOMAINS_APP_ORIGIN}${signInPathReturningTo(appPathFor(returnPath, storefront))}`,
    );
    return;
  }
  const challenge = await createStorefrontSignInChallenge();
  const params = new URLSearchParams({
    [STOREFRONT_SIGN_IN_ORIGIN_PARAM]: window.location.origin,
    [STOREFRONT_SIGN_IN_CHALLENGE_PARAM]: challenge,
    [STOREFRONT_SIGN_IN_RETURN_PARAM]: safeStorefrontReturnPath(returnPath) ?? "/",
  });
  window.location.assign(`${ORG_DOMAINS_APP_ORIGIN}${STOREFRONT_SIGN_IN_PATH}?${params}`);
}
