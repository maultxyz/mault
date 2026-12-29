import { ApiStatusError } from "@/lib/api/api-status-error";
import { clearStorefrontAuthSession } from "@/lib/auth/storefront-session";
import { IS_ORG_STOREFRONT_HOST } from "@/lib/constants/org-domains";
import { neon } from "@/lib/auth/client";
import {
  getImpersonationState,
  leaveEndedImpersonation,
} from "@/lib/auth/impersonation";
import { setLocalToken } from "@/lib/auth/local-token";
import {
  getAuthSession,
  getOrgId,
  refreshAuthTokenRejectedByApi,
} from "@/lib/auth/session";
import { API_BASE, APP_ROOT_PATH_PREFIX } from "@/lib/constants/api";
import { IMPERSONATION_VIEW_ONLY_TOAST_ID } from "@/lib/constants/toast";
import { toast } from "@/lib/toast";
import i18n from "i18next";
import { getLinkedPiLocalSession } from "@/lib/linked-pi-local-session";
import type {
  ApiGetOptions,
  ApiPostFormOptions,
  AuthenticatedRequestInit,
  AuthenticatedResponse,
} from "@/lib/interfaces/api-client";
import { AUTH_PROVIDER, SIGNED_OUT_PARAM, SIGN_IN_PATH } from "@/lib/constants/auth";
import { setOrgAccessLock } from "@/lib/org-access-lock";
import { getPlanPreview } from "@/lib/plan-preview";
import {
  APP_BOOTSTRAP_PATH,
  createAppBootstrapReader,
  type AppBootstrap,
  type Result,
  IMPERSONATION_VIEW_ONLY_ERROR_CODE,
  ORG_ACCESS_LOCK_HTTP_STATUS,
  PLAN_PREVIEW_HEADER,
  readOrgAccessLock,
} from "@magic-vault/shared";


export async function getRequestAuth(): Promise<{
  token: string | null;
  orgId: string | null;
}> {
  const linkedPiLocalSession = getLinkedPiLocalSession();
  if (linkedPiLocalSession) {
    return { token: null, orgId: linkedPiLocalSession.orgId };
  }
  const impersonation = getImpersonationState();
  if (impersonation) {
    return {
      token: impersonation.token,
      orgId: impersonation.activeOrgId ?? null,
    };
  }
  const session = await getAuthSession();
  return { token: session?.token ?? null, orgId: getOrgId(session) };
}

export async function getAuthHeaders(): Promise<HeadersInit> {
  const { token, orgId } = await getRequestAuth();
  const planPreview = getPlanPreview();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(orgId ? { "X-Org-Id": orgId } : {}),
    ...(planPreview ? { [PLAN_PREVIEW_HEADER]: planPreview } : {}),
  };
}

let forbiddenHandled = false;

async function handleOrgAccessLock(res: Response): Promise<void> {
  if (res.status !== ORG_ACCESS_LOCK_HTTP_STATUS) return;
  const { orgId } = await getRequestAuth();
  if (!orgId) return;
  const lock = await readOrgAccessLock(res, orgId);
  if (!lock) return;
  setOrgAccessLock(lock);
  throw new ApiStatusError(res.status);
}

export async function handleForbidden(res: Response): Promise<void> {
  await handleOrgAccessLock(res);
  if (res.status !== 403) return;
  if (getLinkedPiLocalSession() || getImpersonationState()) {
    throw new ApiStatusError(403);
  }
  if (IS_ORG_STOREFRONT_HOST) {
    clearStorefrontAuthSession();
    throw new ApiStatusError(403);
  }
  if (!forbiddenHandled) {
    forbiddenHandled = true;
    if (AUTH_PROVIDER === "local") {
      setLocalToken(null);
    } else {
      await neon.auth.signOut();
    }
    window.location.href = `${SIGN_IN_PATH}?${SIGNED_OUT_PARAM}=1`;
  }
  throw new ApiStatusError(403);
}

async function handleViewOnlyRefusal(res: Response): Promise<void> {
  if (res.status !== 409) return;
  const answer = (await res.clone().json().catch(() => null)) as { errorCode?: string } | null;
  if (answer?.errorCode !== IMPERSONATION_VIEW_ONLY_ERROR_CODE) return;
  const message = i18n.t("common:impersonation.viewOnlyBlocked");
  if (navigator.userActivation?.isActive) {
    toast.warning(message, { id: IMPERSONATION_VIEW_ONLY_TOAST_ID });
  }
  throw new Error(message);
}

async function checkResponse(
  res: Response,
  wasImpersonating: boolean,
): Promise<void> {
  if (res.status === 401 && wasImpersonating) leaveEndedImpersonation();
  if (wasImpersonating) await handleViewOnlyRefusal(res);
  await handleForbidden(res);
  if (!res.ok) throw new ApiStatusError(res.status);
}

export async function publicGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new ApiStatusError(res.status);
  return res.json();
}

export async function fetchWithAuthRetry(
  path: string,
  init: AuthenticatedRequestInit = {},
): Promise<AuthenticatedResponse> {
  init.signal?.throwIfAborted();
  const sendRequest = async (authHeaders: Record<string, string>) => {
    init.signal?.throwIfAborted();
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { ...authHeaders, ...init.headers },
    });
    init.signal?.throwIfAborted();
    return response;
  };
  const authHeaders = (await getAuthHeaders()) as Record<string, string>;
  const rejectedToken = authHeaders.Authorization?.slice("Bearer ".length);
  const wasImpersonating =
    !!rejectedToken && getImpersonationState()?.token === rejectedToken;
  const res = await sendRequest(authHeaders);
  if (res.status !== 401 || wasImpersonating || !rejectedToken) {
    return { res, wasImpersonating };
  }
  const refreshedToken = await refreshAuthTokenRejectedByApi(rejectedToken);
  if (!refreshedToken) return { res, wasImpersonating };
  return {
    res: await sendRequest({ ...authHeaders, Authorization: `Bearer ${refreshedToken}` }),
    wasImpersonating,
  };
}

const readThroughAppBootstrap = createAppBootstrapReader({
  loadBootstrap: async () =>
    (await requestJson<Result<AppBootstrap>>(`/api${APP_BOOTSTRAP_PATH}`)).data ?? null,
});

export async function apiGet<T>(path: string, options: ApiGetOptions = {}): Promise<T> {
  const loadAlone = () => requestJson<T>(path, options);
  if (!window.location.pathname.startsWith(APP_ROOT_PATH_PREFIX) || getLinkedPiLocalSession()) return loadAlone();
  const { orgId } = await getRequestAuth();
  if (!orgId) return loadAlone();
  const result = await readThroughAppBootstrap<T>(
    {
      path: path.replace(/^\/api/, ""),
      orgId,
      sessionKey: JSON.stringify([orgId, getPlanPreview() ?? null, getImpersonationState()?.token ?? null]),
    },
    loadAlone,
  );
  options.signal?.throwIfAborted();
  return result;
}

async function requestJson<T>(path: string, { signal }: ApiGetOptions = {}): Promise<T> {
  const { res, wasImpersonating } = await fetchWithAuthRetry(path, { signal });
  await checkResponse(res, wasImpersonating);
  signal?.throwIfAborted();
  const result = await res.json();
  signal?.throwIfAborted();
  return result;
}

export async function apiGetBlob(path: string): Promise<Blob> {
  const { res, wasImpersonating } = await fetchWithAuthRetry(path);
  await checkResponse(res, wasImpersonating);
  return res.blob();
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const { res, wasImpersonating } = await fetchWithAuthRetry(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  await checkResponse(res, wasImpersonating);
  return res.json();
}

export async function apiPostBlob(path: string, body: unknown): Promise<Blob> {
  const { res, wasImpersonating } = await fetchWithAuthRetry(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await checkResponse(res, wasImpersonating);
  return res.blob();
}

export async function apiPut<T>(path: string, body?: unknown): Promise<T> {
  const { res, wasImpersonating } = await fetchWithAuthRetry(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  await checkResponse(res, wasImpersonating);
  return res.json();
}

export async function apiDelete<T>(path: string): Promise<T> {
  const { res, wasImpersonating } = await fetchWithAuthRetry(path, { method: "DELETE" });
  await checkResponse(res, wasImpersonating);
  return res.json();
}

export async function apiPostForm<T>(
  path: string,
  formData: FormData,
  { timeoutMs, reportsHttpStatus = false }: ApiPostFormOptions = {},
): Promise<T> {
  const { res, wasImpersonating } = await fetchWithAuthRetry(path, {
    method: "POST",
    body: formData,
    signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
  });
  try {
    await checkResponse(res, wasImpersonating);
  } catch (error) {
    if (reportsHttpStatus && !(error instanceof ApiStatusError)) {
      throw new ApiStatusError(res.status);
    }
    throw error;
  }
  return res.json();
}
