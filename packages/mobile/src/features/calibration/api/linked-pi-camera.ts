import {
  PI_HOST_CAMERA_ID_PARAM,
  PI_HOST_CAMERA_QUALITY_PARAM,
  piHostCameraHelperPath,
  piHostCameraPath,
  type PiCameraDevice,
  type PiLinkCameraHelperAction,
} from "@magic-vault/shared";
import { apiGet, apiPost, getRequestAuth } from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/config";
import { LINKED_PI_CAMERA_DEFAULT_ASPECT_RATIO } from "@/lib/constants/linked-pi-camera";
import type {
  LinkedPiCameraHealth,
  LinkedPiCameraHealthResponse,
  LinkedPiCameraRange,
} from "@/lib/interfaces/linked-pi-camera";

function helperPath(hostGuid: string, action: PiLinkCameraHelperAction, cameraId: string | null): string {
  const path = `/api${piHostCameraHelperPath(hostGuid, action)}`;
  return cameraId ? `${path}?${new URLSearchParams({ [PI_HOST_CAMERA_ID_PARAM]: cameraId })}` : path;
}

function toRange(range: Partial<LinkedPiCameraRange> | null | undefined): LinkedPiCameraRange | null {
  if (typeof range?.min !== "number" || typeof range.max !== "number" || range.max <= range.min) return null;
  return { min: range.min, max: range.max, step: range.step || 1 };
}

export async function listLinkedPiCameras(hostGuid: string): Promise<PiCameraDevice[]> {
  return (await apiGet<{ devices: PiCameraDevice[] }>(helperPath(hostGuid, "devices", null))).devices;
}

export async function readLinkedPiCameraHealth(hostGuid: string, cameraId: string | null): Promise<LinkedPiCameraHealth> {
  const health = await apiGet<LinkedPiCameraHealthResponse>(helperPath(hostGuid, "health", cameraId));
  const zoomRange = toRange(health.zoom);
  return {
    aspectRatio: health.width && health.height ? health.width / health.height : LINKED_PI_CAMERA_DEFAULT_ASPECT_RATIO,
    focusRange: toRange(health.focus),
    focus: health.focusMode === "manual" ? (health.lensPosition ?? null) : null,
    zoomRange,
    zoom: zoomRange ? (health.zoomLevel ?? zoomRange.min) : null,
  };
}

export async function setLinkedPiCameraFocus(
  hostGuid: string,
  cameraId: string | null,
  value: number | null,
  persist: boolean,
): Promise<void> {
  await apiPost(helperPath(hostGuid, "focus", cameraId), {
    ...(value === null ? { mode: "auto" } : { mode: "manual", lensPosition: value }),
    ...(persist ? {} : { persist: false }),
  });
}

export async function setLinkedPiCameraZoom(hostGuid: string, cameraId: string | null, value: number): Promise<void> {
  await apiPost(helperPath(hostGuid, "zoom", cameraId), { zoomLevel: value });
}

export async function linkedPiCameraSocketUrl(hostGuid: string, cameraId: string | null): Promise<string | null> {
  const { token, orgId } = await getRequestAuth();
  if (!token || !orgId) return null;
  const params = new URLSearchParams({ token, orgId, [PI_HOST_CAMERA_QUALITY_PARAM]: "calibration" });
  if (cameraId) params.set(PI_HOST_CAMERA_ID_PARAM, cameraId);
  return `${API_BASE.replace(/^http/, "ws")}/api${piHostCameraPath(hostGuid)}?${params.toString()}`;
}
