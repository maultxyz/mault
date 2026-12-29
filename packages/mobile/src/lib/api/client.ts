import {
  APP_BOOTSTRAP_PATH,
  createAppBootstrapReader,
  PLAN_PREVIEW_HEADER,
  readOrgAccessLock,
  type AppBootstrap,
  type Result,
} from "@magic-vault/shared";
import { ApiResultError } from "@/lib/api/api-result-error";
import { ApiStatusError } from "@/lib/api/api-status-error";
import { lockOrg } from "@/lib/api/org-access-lock";
import { UpgradeRequiredError } from "@/lib/api/upgrade-required-error";
import { getPlanPreviewForSignedInAdmin } from "@/lib/auth/plan-preview";
import {
  getAccessToken,
  getActiveOrgId,
  getSessionToken,
  isRejectedSessionUnrecoverable,
  refreshAccessTokenRejectedByApi,
  refreshProfileAfterForbidden,
  signOutBecause,
} from "@/lib/auth/session";
import { API_BASE } from "@/lib/constants/config";
import type { ApiRequestOptions, RequestAuth } from "@/lib/interfaces/api";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";
import { privateInventoryError } from "@/lib/private-inventory-errors";

export async function getRequestAuth(): Promise<RequestAuth> {
  return { token: await getAccessToken(), orgId: getActiveOrgId() };
}

export function resolveRequestOrgId(orgId?: string | null): string | null {
  return orgId === undefined ? getActiveOrgId() : orgId;
}

export async function getAuthHeaders(orgId?: string | null): Promise<Record<string, string>> {
  const auth = await getRequestAuth();
  const org = orgId === undefined ? auth.orgId : orgId;
  const planPreview = getPlanPreviewForSignedInAdmin();
  return {
    ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    ...(org ? { "X-Org-Id": org } : {}),
    ...(planPreview ? { [PLAN_PREVIEW_HEADER]: planPreview } : {}),
  };
}

export function handleForbidden(res: Response): void {
  if (res.status !== 403) return;
  refreshProfileAfterForbidden();
  throw new ApiStatusError(403);
}

export async function trackOrgAccessLock(res: Response, orgId: string | null): Promise<void> {
  if (!orgId) return;
  const lock = await readOrgAccessLock(res, orgId);
  if (lock) lockOrg(lock);
}

export async function apiRequest<T>(
  path: string,
  { method = "GET", body, form, orgId, acceptStatuses = [], timeoutMs }: ApiRequestOptions = {},
): Promise<T> {
  const sessionTokenAtRequest = getSessionToken();
  const headers = await getAuthHeaders(orgId);
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const abortController = timeoutMs != null ? new AbortController() : null;
  const abortTimer = abortController ? setTimeout(() => abortController.abort(), timeoutMs) : null;
  try {
    const sendRequest = (requestHeaders: Record<string, string>) =>
      fetch(`${API_BASE}${path}`, {
        method,
        headers: requestHeaders,
        body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
        signal: abortController?.signal,
      });
    let res = await sendRequest(headers);
    const rejectedToken = headers.Authorization?.slice("Bearer ".length);
    if (res.status === 401 && rejectedToken) {
      const refreshedToken = await refreshAccessTokenRejectedByApi(rejectedToken);
      if (refreshedToken) {
        res = await sendRequest({ ...headers, Authorization: `Bearer ${refreshedToken}` });
      } else if (
        sessionTokenAtRequest &&
        sessionTokenAtRequest === getSessionToken() &&
        (await isRejectedSessionUnrecoverable())
      ) {
        void signOutBecause("session-expired");
        throw new ApiStatusError(401);
      }
    }
    handleForbidden(res);
    await trackOrgAccessLock(res, resolveRequestOrgId(orgId));
    if (!res.ok && !acceptStatuses.includes(res.status)) {
      throw new ApiStatusError(res.status);
    }
    return (await res.json()) as T;
  } finally {
    if (abortTimer) clearTimeout(abortTimer);
  }
}

export function apiPostText(path: string, body: unknown): Promise<string> {
  return apiRequestText("POST", path, body);
}

export function apiGetText(path: string): Promise<string> {
  return apiRequestText("GET", path);
}

async function apiRequestText(method: "GET" | "POST", path: string, body?: unknown): Promise<string> {
  const orgId = resolveRequestOrgId();
  const headers = await getAuthHeaders();
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  handleForbidden(res);
  await trackOrgAccessLock(res, orgId);
  if (!res.ok) throw new ApiStatusError(res.status);
  return res.text();
}

const readThroughAppBootstrap = createAppBootstrapReader({
  loadBootstrap: async () =>
    (await apiRequest<Result<AppBootstrap>>(`/api${APP_BOOTSTRAP_PATH}`)).data ?? null,
});

export function apiGet<T>(path: string): Promise<T> {
  const loadAlone = () => apiRequest<T>(path);
  const orgId = getActiveOrgId();
  if (!orgId) return loadAlone();
  return readThroughAppBootstrap<T>(
    {
      path: path.replace(/^\/api/, ""),
      orgId,
      sessionKey: JSON.stringify([orgId, getPlanPreviewForSignedInAdmin() ?? null, getSessionToken()]),
    },
    loadAlone,
  );
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: "POST", body: body ?? {} });
}

export function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: "PUT", body: body ?? {} });
}

export function apiDelete<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "DELETE" });
}

export function apiPostForm<T>(path: string, form: FormData, timeoutMs?: number): Promise<T> {
  return apiRequest<T>(path, { method: "POST", form, timeoutMs });
}

export async function unwrap<T>(
  request: Promise<{ success: boolean; data?: T; message?: string; upgradeRequired?: boolean; errorCode?: string }>,
): Promise<T> {
  const result = await request;
  if (!result.success && result.upgradeRequired) {
    throw new UpgradeRequiredError(result.message ?? "Upgrade required.");
  }
  if (!result.success || result.data === undefined) {
    throw privateInventoryError(result) ?? new ApiResultError(result.message ?? "Request failed.");
  }
  return result.data;
}

export async function unwrapOr<T>(
  request: Promise<{ success: boolean; data?: T | null; message?: string; errorCode?: string }>,
  fallbackWhenEmpty: T,
): Promise<T> {
  const result = await request;
  if (!result.success) {
    throw privateInventoryError(result) ?? new ApiResultError(result.message ?? API_RESULT_DEFAULT_MESSAGE);
  }
  return result.data ?? fallbackWhenEmpty;
}
