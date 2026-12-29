import {
  ORG_STOREFRONT_HOST_HEADER,
  SHARE_LINK_TOKEN_PARAM,
  bareShareLinkGuid,
  bareShareLinkPath,
  httpsOriginFor,
  normalizeHostname,
  orgProfilePath,
  publicShareLinkPath,
  shareLinkKindOfToken,
  shareLinkPath,
  shopCatalogPath,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { SHARE_PREVIEW_ROUTE_PATH } from "../../lib/constants/share-preview";
import { getPublicApiBaseUrl, getWebUrl } from "../../lib/constants/urls";
import type { SharePreviewRequest } from "../../lib/interfaces/share-preview";
import { isOrgSubdomainHostname, orgProfilesOrigin, resolveOrgStorefront } from "../../lib/org-domains";
import { rejectWhenVisitorRateLimited } from "../../lib/share-link-rate-limit";
import { findPublicShareLinkTarget } from "../../lib/share-links";
import { loadSharePreview } from "../../lib/share-preview";
import { parseSharePreviewPath, renderSharePreviewHtml } from "../../lib/share-preview-html";
import type { AppEnv } from "../../middleware/auth";

async function withPublicShareLinkCredentials(request: SharePreviewRequest): Promise<SharePreviewRequest> {
  if (request.token || (request.kind !== "collection" && request.kind !== "storage")) return request;
  const target = await findPublicShareLinkTarget(request.subjectKey);
  if (!target || target.kind !== request.kind) return request;
  return { ...request, subjectKey: target.subjectGuid, token: target.token };
}

async function storefrontRootPreviewRequest(
  storefrontHost: string,
): Promise<{ request: SharePreviewRequest; pageUrl: string | null } | null> {
  const storefront = await resolveOrgStorefront(storefrontHost);
  const rootPath = storefront?.shopCatalogGuid
    ? shopCatalogPath(storefront.shopCatalogGuid, null)
    : storefront?.handle
      ? orgProfilePath(storefront.handle)
      : null;
  const request = rootPath ? parseSharePreviewPath(rootPath) : null;
  if (!request) return null;
  const opensOnAppHost = request.kind === "profile" && isOrgSubdomainHostname(storefrontHost);
  return { request, pageUrl: opensOnAppHost ? null : `${httpsOriginFor(storefrontHost)}/` };
}

async function bareShareLinkPreviewRequest(
  linkGuid: string,
  token: string | null,
  storefrontHost: string | null,
): Promise<{ request: SharePreviewRequest; pageUrl: string | null } | null> {
  const kind = token
    ? shareLinkKindOfToken(token)
    : ((await findPublicShareLinkTarget(linkGuid))?.kind ?? null);
  if (!kind) return null;
  const request = parseSharePreviewPath(
    token ? shareLinkPath(kind, linkGuid, token) : publicShareLinkPath(kind, linkGuid),
  );
  if (!request) return null;
  return {
    request,
    pageUrl: storefrontHost
      ? `${httpsOriginFor(storefrontHost)}${bareShareLinkPath(linkGuid, token)}`
      : null,
  };
}

export const sharePreviewRoute = new Hono<AppEnv>().get(
  `${SHARE_PREVIEW_ROUTE_PATH}/*`,
  async (c) => {
    const rejection = rejectWhenVisitorRateLimited(c);
    if (rejection) return rejection;
    const url = new URL(c.req.url);
    const prefixEnd = url.pathname.indexOf(SHARE_PREVIEW_ROUTE_PATH) + SHARE_PREVIEW_ROUTE_PATH.length;
    const sharePath = url.pathname.slice(prefixEnd);
    const storefrontHost = normalizeHostname(c.req.header(ORG_STOREFRONT_HOST_HEADER) ?? "");
    const bareLinkGuid = bareShareLinkGuid(sharePath);
    const resolvedPreview = bareLinkGuid
      ? await bareShareLinkPreviewRequest(
          bareLinkGuid,
          url.searchParams.get(SHARE_LINK_TOKEN_PARAM),
          storefrontHost,
        )
      : storefrontHost && (sharePath === "" || sharePath === "/")
        ? await storefrontRootPreviewRequest(storefrontHost)
        : null;
    const parsedRequest = resolvedPreview?.request ?? parseSharePreviewPath(`${sharePath}${url.search}`);
    if (!parsedRequest) return c.body(null, 204);
    const request = await withPublicShareLinkCredentials(parsedRequest);
    const preview = await loadSharePreview(request);
    const profilesOrigin = request.kind === "profile" ? orgProfilesOrigin() : null;
    const pageUrl =
      resolvedPreview?.pageUrl ?? (profilesOrigin ? `${profilesOrigin}${request.pathWithQuery}` : null);
    c.header("Cache-Control", "no-store");
    return c.html(
      renderSharePreviewHtml(
        preview,
        getWebUrl(),
        getPublicApiBaseUrl(),
        pageUrl,
      ),
    );
  },
);
