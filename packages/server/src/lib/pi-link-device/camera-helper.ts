import {
  PI_CAMERA_ID_PATTERN,
  PI_LINK_CAMERA_HELPER_ACTIONS,
  type PiLinkCameraHelperAction,
  type PiLinkScanActionResult,
} from "@magic-vault/shared";
import { PI_CAMERA_ACTIONS, PI_CAMERA_HELPER_URL } from "../constants/pi-camera";
import {
  PI_CAMERA_FOCUS_MODES,
  PI_HOST_SCAN_RUNNING_CODE,
  PI_LINK_CAMERA_HELPER_TIMEOUT_MS,
  PI_LINK_CAMERA_REQUEST_INVALID_MESSAGE,
  PI_LINK_CAMERA_UNAVAILABLE_MESSAGE,
  PI_LINK_SCAN_RUNNING_MESSAGE,
} from "../constants/pi-hosts";
import type { PiCameraHelperRequest } from "../interfaces/pi-hosts";

export const piLinkCameraHelperRuntime = {
  fetch: (url: string, init: RequestInit) => fetch(url, init),
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function focusBody(raw: unknown): Record<string, unknown> | null {
  if (!isRecord(raw) || typeof raw.mode !== "string" || !PI_CAMERA_FOCUS_MODES.includes(raw.mode)) return null;
  const body: Record<string, unknown> = { mode: raw.mode };
  if (raw.lensPosition !== undefined) {
    if (typeof raw.lensPosition !== "number" || !Number.isFinite(raw.lensPosition)) return null;
    body.lensPosition = raw.lensPosition;
  }
  if (raw.persist !== undefined) {
    if (typeof raw.persist !== "boolean") return null;
    body.persist = raw.persist;
  }
  return body;
}

function zoomBody(raw: unknown): Record<string, unknown> | null {
  if (!isRecord(raw) || typeof raw.zoomLevel !== "number" || !Number.isFinite(raw.zoomLevel)) return null;
  return { zoomLevel: raw.zoomLevel };
}

export function parsePiCameraHelperRequest(raw: unknown): PiCameraHelperRequest | null {
  if (!isRecord(raw) || typeof raw.helperAction !== "string") return null;
  const action = raw.helperAction as PiLinkCameraHelperAction;
  if (!PI_LINK_CAMERA_HELPER_ACTIONS.includes(action)) return null;
  if (raw.cameraId !== undefined && (typeof raw.cameraId !== "string" || !PI_CAMERA_ID_PATTERN.test(raw.cameraId)))
    return null;
  const cameraId = raw.cameraId as string | undefined;
  if (action === "focus") {
    const body = focusBody(raw.body);
    return body ? { action, cameraId, body } : null;
  }
  if (action === "zoom") {
    const body = zoomBody(raw.body);
    return body ? { action, cameraId, body } : null;
  }
  return { action, cameraId, body: null };
}

function failed(status: number, message: string, code?: string): PiLinkScanActionResult {
  return { status, body: { success: false, message, ...(code ? { code } : {}) } };
}

export async function runPiCameraHelperCommand(
  raw: unknown,
  isScanning: () => boolean,
): Promise<PiLinkScanActionResult> {
  const request = parsePiCameraHelperRequest(raw);
  if (!request) return failed(400, PI_LINK_CAMERA_REQUEST_INVALID_MESSAGE);
  const method = PI_CAMERA_ACTIONS[request.action];
  if (method === "POST" && isScanning()) return failed(409, PI_LINK_SCAN_RUNNING_MESSAGE, PI_HOST_SCAN_RUNNING_CODE);
  const url = new URL(`${PI_CAMERA_HELPER_URL}/${request.action}`);
  if (request.cameraId) url.searchParams.set("cameraId", request.cameraId);
  try {
    const response = await piLinkCameraHelperRuntime.fetch(url.toString(), {
      method,
      headers: method === "POST" ? { "Content-Type": "application/json" } : undefined,
      body: method === "POST" ? JSON.stringify(request.body) : undefined,
      signal: AbortSignal.timeout(PI_LINK_CAMERA_HELPER_TIMEOUT_MS),
    });
    const text = await response.text();
    if (!response.ok) return failed(response.status, text || PI_LINK_CAMERA_UNAVAILABLE_MESSAGE);
    return { status: 200, body: { success: true, helper: text ? JSON.parse(text) : {} } };
  } catch {
    return failed(503, PI_LINK_CAMERA_UNAVAILABLE_MESSAGE);
  }
}
