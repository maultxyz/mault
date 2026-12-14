import {
  ORG_CUSTOM_DOMAIN_MAX_LENGTH,
  ORG_STOREFRONT_HOST_PARAM,
  normalizeHostname,
  type OrgStorefrontHost,
  type Result,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { ORG_STOREFRONT_RATE_LIMIT_KEY_PREFIX } from "../../lib/constants/org-domains";
import { resolveOrgStorefront } from "../../lib/org-domains";
import { findStorefrontSignInOrgId } from "../../lib/storefront-auth";
import { rejectWhenShareLinkRateLimited } from "../../lib/share-link-rate-limit";
import type { AppEnv } from "../../middleware/auth";

export const publicOrgStorefrontRoute = new Hono<AppEnv>().get("/org-storefront", async (c) => {
  const host = normalizeHostname(c.req.query(ORG_STOREFRONT_HOST_PARAM) ?? "");
  if (!host || host.length > ORG_CUSTOM_DOMAIN_MAX_LENGTH) {
    return c.json({ success: false, message: "Not found." }, 404);
  }
  const rejection = rejectWhenShareLinkRateLimited(c, `${ORG_STOREFRONT_RATE_LIMIT_KEY_PREFIX}${host}`);
  if (rejection) return rejection;
  const storefront = await resolveOrgStorefront(host);
  if (!storefront) return c.json({ success: false, message: "Not found." }, 404);
  const result: Result<OrgStorefrontHost> = {
    success: true,
    message: "Found.",
    data: {
      name: storefront.name,
      handle: storefront.handle,
      shopCatalogGuid: storefront.shopCatalogGuid,
      ...((await findStorefrontSignInOrgId(host)) ? { supportsSignIn: true } : {}),
    },
  };
  return c.json(result);
});
