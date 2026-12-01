import { ApiStatusError } from "@/lib/api/api-status-error";
import {
  getAuthHeaders,
  handleForbidden,
  trackMemberSeatLimit,
} from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/config";
import {
  buildScanSaveRequest,
  SCAN_SAVE_ACCEPTED_STATUSES,
  SCAN_SAVE_REQUEST_TIMEOUT_MS,
  throwIfMemberSeatLimit,
  type SortOnlyScanRequest,
} from "@magic-vault/shared";
import type { CardSaveResult, PendingScanSave } from "@/lib/interfaces/scanner";
import { getSessionSnapshot } from "@/lib/auth/session";
import { PendingSaveOwnerSignedOutError } from "@/features/scanner/lib/pending-save-owner-signed-out-error";

async function fetchWithScanSaveTimeout(
  url: string,
  init: RequestInit,
): Promise<Response> {
  const abortController = new AbortController();
  const abortTimer = setTimeout(
    () => abortController.abort(),
    SCAN_SAVE_REQUEST_TIMEOUT_MS,
  );
  try {
    return await fetch(url, { ...init, signal: abortController.signal });
  } finally {
    clearTimeout(abortTimer);
  }
}

export async function sendScanSave(
  save: PendingScanSave,
  isRetry: boolean,
): Promise<CardSaveResult> {
  if (save.userId && save.userId !== getSessionSnapshot().user?.id) {
    throw new PendingSaveOwnerSignedOutError();
  }
  const path = save.kind === "card" ? "cards" : "unmatched";
  const res = await fetchWithScanSaveTimeout(
    `${API_BASE}/api/collections/${save.collectionGuid}/${path}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await getAuthHeaders(save.orgId)),
      },
      body: JSON.stringify(
        buildScanSaveRequest(save.record, {
          deviceGuid: save.deviceGuid,
          isRetry,
          storageLocationGuid:
            save.kind === "card" ? save.storageLocationGuid : undefined,
        }),
      ),
    },
  );
  if (!isRetry) handleForbidden(res);
  await trackMemberSeatLimit(res, save.orgId);
  await throwIfMemberSeatLimit(res);
  if (res.ok || SCAN_SAVE_ACCEPTED_STATUSES.includes(res.status)) {
    return (await res.json()) as CardSaveResult;
  }
  throw new ApiStatusError(res.status);
}

export async function sendSortOnlyScan(
  orgId: string | null,
  collectionGuid: string,
  record: SortOnlyScanRequest,
): Promise<CardSaveResult> {
  const response = await fetchWithScanSaveTimeout(
    `${API_BASE}/api/collections/${collectionGuid}/cards/sorted`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await getAuthHeaders(orgId)),
      },
      body: JSON.stringify(record),
    },
  );
  handleForbidden(response);
  await trackMemberSeatLimit(response, orgId);
  await throwIfMemberSeatLimit(response);
  if (response.ok || response.status === 402)
    return response.json() as Promise<CardSaveResult>;
  throw new ApiStatusError(response.status);
}
