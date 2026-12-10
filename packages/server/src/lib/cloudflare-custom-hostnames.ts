import {
  CLOUDFLARE_API_ROOT,
  CLOUDFLARE_DUPLICATE_CUSTOM_HOSTNAME_ERROR_CODES,
  CLOUDFLARE_REQUEST_TIMEOUT_MS,
  getCloudflareApiToken,
  getCloudflareZoneId,
} from "./constants/org-domains";
import type {
  CloudflareApiResponse,
  CloudflareCustomHostname,
  CloudflareCustomHostnameCreation,
} from "./interfaces/org-domains";

export function cloudflareCustomHostnamesConfigured(): boolean {
  return !!getCloudflareApiToken() && !!getCloudflareZoneId();
}

function customHostnamesUrl(customHostnameId?: string): string {
  const base = `${CLOUDFLARE_API_ROOT}/zones/${encodeURIComponent(getCloudflareZoneId() ?? "")}/custom_hostnames`;
  return customHostnameId ? `${base}/${encodeURIComponent(customHostnameId)}` : base;
}

async function callCloudflare<T>(
  url: string,
  init: RequestInit,
): Promise<{ status: number; body: CloudflareApiResponse<T> | null }> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${getCloudflareApiToken() ?? ""}`,
      "Content-Type": "application/json",
    },
    redirect: "error",
    signal: AbortSignal.timeout(CLOUDFLARE_REQUEST_TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => null)) as CloudflareApiResponse<T> | null;
  return { status: response.status, body };
}

function cloudflareFailure(action: string, status: number, body: CloudflareApiResponse<unknown> | null): Error {
  const codes = (body?.errors ?? []).map((error) => error.code).join(",") || "none";
  return new Error(`Cloudflare custom hostname ${action} failed (HTTP ${status}, codes ${codes})`);
}

export async function createCloudflareCustomHostname(
  hostname: string,
): Promise<CloudflareCustomHostnameCreation> {
  const { status, body } = await callCloudflare<CloudflareCustomHostname>(customHostnamesUrl(), {
    method: "POST",
    body: JSON.stringify({
      hostname,
      ssl: { method: "http", type: "dv", settings: { min_tls_version: "1.2" } },
    }),
  });
  if (body?.success && body.result) return { kind: "created", customHostname: body.result };
  const isDuplicate = (body?.errors ?? []).some((error) =>
    CLOUDFLARE_DUPLICATE_CUSTOM_HOSTNAME_ERROR_CODES.includes(error.code),
  );
  if (isDuplicate) return { kind: "taken" };
  throw cloudflareFailure("create", status, body);
}

export async function getCloudflareCustomHostname(
  customHostnameId: string,
): Promise<CloudflareCustomHostname | null> {
  const { status, body } = await callCloudflare<CloudflareCustomHostname>(
    customHostnamesUrl(customHostnameId),
    { method: "GET" },
  );
  if (status === 404) return null;
  if (body?.success && body.result) return body.result;
  throw cloudflareFailure("read", status, body);
}

export async function deleteCloudflareCustomHostname(customHostnameId: string): Promise<void> {
  const { status, body } = await callCloudflare<unknown>(customHostnamesUrl(customHostnameId), {
    method: "DELETE",
  });
  if (status === 404 || body?.success) return;
  throw cloudflareFailure("delete", status, body);
}
