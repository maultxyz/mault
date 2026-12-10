import {
  ORG_STOREFRONT_HOST_HEADER,
  httpsOriginFor,
  normalizeHostname,
  orgProfilePath,
  shopCatalogPath,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { SHARE_PREVIEW_ROUTE_PATH } from "../../lib/constants/share-preview";
import { getPublicApiBaseUrl, getWebUrl } from "../../lib/constants/urls";
import type { SharePreviewRequest } from "../../lib/interfaces/share-preview";
import { resolveOrgStorefront } from "../../lib/org-domains";
import { loadSharePreview } from "../../lib/share-preview";
import { parseSharePreviewPath, renderSharePreviewHtml } from "../../lib/share-preview-html";
import type { AppEnv } from "../../middleware/auth";

async function storefrontRootPreviewRequest(
  storefrontHost: string,
): Promise<{ request: SharePreviewRequest; pageUrl: string } | null> {
  const storefront = await resolveOrgStorefront(storefrontHost);
  const rootPath = storefront?.shopCatalogGuid
    ? shopCatalogPath(storefront.shopCatalogGuid, null)
    : storefront
      ? orgProfilePath(storefront.handle)
      : null;
  const request = rootPath ? parseSharePreviewPath(rootPath) : null;
  return request ? { request, pageUrl: `${httpsOriginFor(storefrontHost)}/` } : null;
}

export const sharePreviewRoute = new Hono<AppEnv>().get(
  `${SHARE_PREVIEW_ROUTE_PATH}/*`,
  async (c) => {
    const url = new URL(c.req.url);
    const prefixEnd = url.pathname.indexOf(SHARE_PREVIEW_ROUTE_PATH) + SHARE_PREVIEW_ROUTE_PATH.length;
    const sharePath = url.pathname.slice(prefixEnd);
    const storefrontHost = normalizeHostname(c.req.header(ORG_STOREFRONT_HOST_HEADER) ?? "");
    const storefrontRoot =
      storefrontHost && (sharePath === "" || sharePath === "/")
        ? await storefrontRootPreviewRequest(storefrontHost)
        : null;
    const request = storefrontRoot?.request ?? parseSharePreviewPath(`${sharePath}${url.search}`);
    if (!request) return c.body(null, 204);
    const preview = await loadSharePreview(request);
    c.header("Cache-Control", "no-store");
    return c.html(
      renderSharePreviewHtml(
        preview,
        getWebUrl(),
        getPublicApiBaseUrl(),
        storefrontRoot?.pageUrl ?? null,
      ),
    );
  },
);
