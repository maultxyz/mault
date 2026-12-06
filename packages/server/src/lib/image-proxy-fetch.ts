import { CARD_API_USER_AGENT } from "./constants/card-search";
import { createByteBoundedCache } from "./byte-bounded-cache";
import {
  IMAGE_PROXY_CACHE_MAX_ENTRIES,
  IMAGE_PROXY_CACHE_MAX_ENTRY_BYTES,
  IMAGE_PROXY_CACHE_MAX_TOTAL_BYTES,
  IMAGE_PROXY_CACHE_TTL_MS,
  IMAGE_PROXY_FETCH_TIMEOUT_MS,
  IMAGE_PROXY_MAX_BYTES,
  IMAGE_PROXY_MAX_REDIRECTS,
  IMAGE_PROXY_PRIMARY_HOST_TIMEOUT_MS,
} from "./constants/urls";
import { fallbackImageUrl } from "./image-fallback-url";
import type { ProxiedImage, ProxiedImageFailure } from "./interfaces/image-proxy";

const proxiedImageCache = createByteBoundedCache<ProxiedImage | ProxiedImageFailure>({
  name: "card-image-proxy",
  ttlMs: IMAGE_PROXY_CACHE_TTL_MS,
  maxEntries: IMAGE_PROXY_CACHE_MAX_ENTRIES,
  maxTotalBytes: IMAGE_PROXY_CACHE_MAX_TOTAL_BYTES,
  maxEntryBytes: IMAGE_PROXY_CACHE_MAX_ENTRY_BYTES,
  storedBytesOf: (image) => ("failureReason" in image ? null : image.body.byteLength),
});

async function readBodyUpTo(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const declaredLength = Number(response.headers.get("content-length"));
  if (declaredLength > maxBytes) {
    await response.body?.cancel();
    return null;
  }
  if (!response.body) return new Uint8Array(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    receivedBytes += value.byteLength;
    if (receivedBytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(receivedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function fetchProxiedImage(
  url: string,
  isAllowedUrl: (url: URL) => boolean,
): Promise<ProxiedImage | ProxiedImageFailure> {
  const fallbackUrl = fallbackImageUrl(url);
  if (!fallbackUrl) {
    return fetchImageFromHostWithinTimeout(url, isAllowedUrl, IMAGE_PROXY_FETCH_TIMEOUT_MS);
  }
  const image = await fetchImageFromHostWithinTimeout(
    url,
    isAllowedUrl,
    IMAGE_PROXY_PRIMARY_HOST_TIMEOUT_MS,
  );
  return "failureReason" in image
    ? fetchImageFromHostWithinTimeout(fallbackUrl, isAllowedUrl, IMAGE_PROXY_FETCH_TIMEOUT_MS)
    : image;
}

export function fetchCachedProxiedImage(
  cacheKey: string,
  url: string,
  isAllowedUrl: (url: URL) => boolean,
): Promise<ProxiedImage | ProxiedImageFailure> {
  return proxiedImageCache.get(cacheKey, () => fetchProxiedImage(url, isAllowedUrl));
}

function fetchImageFromHostWithinTimeout(
  url: string,
  isAllowedUrl: (url: URL) => boolean,
  timeoutMs: number,
): Promise<ProxiedImage | ProxiedImageFailure> {
  return fetchImageFromHost(url, isAllowedUrl, timeoutMs).catch(
    (): ProxiedImageFailure => ({ failureReason: "upstream could not be reached" }),
  );
}

async function fetchImageFromHost(
  url: string,
  isAllowedUrl: (url: URL) => boolean,
  timeoutMs: number,
): Promise<ProxiedImage | ProxiedImageFailure> {
  const signal = AbortSignal.timeout(timeoutMs);
  let currentUrl = new URL(url);
  for (let redirects = 0; redirects <= IMAGE_PROXY_MAX_REDIRECTS; redirects++) {
    if (!isAllowedUrl(currentUrl)) {
      return { failureReason: `redirected to a host that is not allowed (${currentUrl.hostname})` };
    }
    const upstream = await fetch(currentUrl.toString(), {
      headers: { "User-Agent": CARD_API_USER_AGENT, Accept: "image/*" },
      redirect: "manual",
      signal,
    });
    const location = upstream.headers.get("location");
    if (upstream.status >= 300 && upstream.status < 400 && location) {
      await upstream.body?.cancel();
      currentUrl = new URL(location, currentUrl);
      continue;
    }
    const contentType = upstream.headers.get("content-type") ?? "";
    if (!upstream.ok) {
      await upstream.body?.cancel();
      return {
        failureReason: `upstream answered ${upstream.status}`,
        upstreamStatus: upstream.status,
      };
    }
    if (!contentType.startsWith("image/") || contentType.startsWith("image/svg")) {
      await upstream.body?.cancel();
      return { failureReason: `upstream sent ${contentType || "no content type"}, not an image` };
    }
    const body = await readBodyUpTo(upstream, IMAGE_PROXY_MAX_BYTES);
    return body
      ? { body, contentType }
      : { failureReason: `image is larger than ${IMAGE_PROXY_MAX_BYTES} bytes` };
  }
  return { failureReason: `more than ${IMAGE_PROXY_MAX_REDIRECTS} redirects` };
}
