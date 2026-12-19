import { getAuthHeaders } from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/api";
import {
  PI_CAMERA_BASE,
  PI_CAMERA_DEVICE_ID,
  PI_CAMERA_HEIGHT,
  PI_CAMERA_LABEL,
  PI_CAMERA_WIDTH,
} from "@/lib/constants/scanner";
import type {
  CameraImageControlRanges,
  CameraImageControlValues,
  CameraRange,
  PiCameraHealth,
} from "@/lib/interfaces/scanner";
import { isPiHost, loadPiHost } from "@/lib/pi-host";
import { applyFocus, currentFocusDistance, manualFocusRange } from "./camera-focus";
import { trackZoomRange } from "./camera-zoom";

import {
  PI_HOST_CAMERA_ID_PARAM,
  PI_HOST_CAMERA_QUALITY_PARAM,
  piHostCameraHelperPath,
  piHostCameraPath,
  piHostCameraReconnectDelayMs,
  type PiCameraDevice,
  type PiLinkCameraHelperAction,
} from "@magic-vault/shared";
import { getRequestAuth } from "@/lib/api/client";
import { toWebSocketUrl } from "./sorter-link";

const piRelayTracks = new WeakSet<MediaStreamTrack>();
const piRelayCameraIds = new WeakMap<MediaStreamTrack, string>();
const piRelayCanvases = new WeakMap<MediaStream, HTMLCanvasElement>();
const linkedPiTracks = new WeakMap<MediaStreamTrack, string>();

function helperCameraId(cameraId?: string | null): string | undefined {
  return cameraId?.startsWith(`${PI_CAMERA_DEVICE_ID}:`)
    ? cameraId.slice(PI_CAMERA_DEVICE_ID.length + 1) : cameraId?.startsWith("/dev/") ? cameraId : undefined;
}

export function piCameraUrl(action: string, cameraId?: string | null, linkedHostGuid?: string | null): string {
  const id = helperCameraId(cameraId);
  const base = linkedHostGuid
    ? `${API_BASE}/api${piHostCameraHelperPath(linkedHostGuid, action as PiLinkCameraHelperAction)}`
    : `${API_BASE}${PI_CAMERA_BASE}/${action}`;
  return `${base}${id ? `?cameraId=${encodeURIComponent(id)}` : ""}`;
}

export function linkedPiHostOfTrack(track: MediaStreamTrack | undefined): string | null {
  return track ? linkedPiTracks.get(track) ?? null : null;
}

export function isPiCameraId(cameraId: string | null | undefined): boolean {
  return cameraId === PI_CAMERA_DEVICE_ID || !!cameraId?.startsWith(`${PI_CAMERA_DEVICE_ID}:`);
}

export async function listPiCameras(linkedHostGuid?: string | null): Promise<MediaDeviceInfo[]> {
  const response = await fetch(piCameraUrl("devices", null, linkedHostGuid), { headers: await getAuthHeaders(), cache: "no-store" });
  if (!response.ok) throw new Error("Could not list Pi cameras");
  const body = await response.json() as { devices: PiCameraDevice[] };
  return body.devices.map((device) => piCameraDevice(device.label, `${PI_CAMERA_DEVICE_ID}:${device.id}`));
}

export function isPiRelayTrack(track: MediaStreamTrack): boolean {
  return piRelayTracks.has(track);
}

export function drawPiRelayFrame(
  stream: MediaStream | null | undefined,
  target: HTMLCanvasElement,
  flipped = false,
): boolean {
  if (!stream) return false;
  const source = piRelayCanvases.get(stream);
  if (!source?.width || !source.height) return false;
  if (target.width !== source.width || target.height !== source.height) {
    target.width = source.width;
    target.height = source.height;
  }
  const context = target.getContext("2d");
  if (!context) return false;
  if (!flipped) {
    context.drawImage(source, 0, 0);
    return true;
  }
  context.save();
  context.translate(target.width, target.height);
  context.rotate(Math.PI);
  context.drawImage(source, 0, 0);
  context.restore();
  return true;
}

export function focusRangeForTrack(
  track: MediaStreamTrack,
): CameraRange | null {
  if (isPiRelayTrack(track)) return null;
  return manualFocusRange(track);
}

export function browserMustUsePiCamera(): boolean {
  return isPiHost();
}

type PiCameraRangeBody = { min?: number; max?: number; step?: number };

function manualPiImageControlValue(
  mode: "auto" | "manual" | undefined,
  value: number | undefined,
): number | null {
  return mode === "manual" && typeof value === "number" ? value : null;
}

function parseCameraRange(
  range: PiCameraRangeBody | null | undefined,
): CameraRange | null {
  return range &&
    typeof range.min === "number" &&
    typeof range.max === "number"
    ? {
        min: range.min,
        max: range.max,
        step: typeof range.step === "number" ? range.step : 1,
      }
    : null;
}

export async function readPiCameraHealth(
  cameraId?: string | null,
  linkedHostGuid?: string | null,
): Promise<PiCameraHealth> {
  if (!linkedHostGuid && !(await loadPiHost())) return { status: "absent" };
  try {
    const response = await fetch(piCameraUrl("health", cameraId, linkedHostGuid), {
      cache: "no-store",
      headers: await getAuthHeaders(),
    });
    if (!response.ok) {
      return { status: response.status === 404 ? "absent" : "down" };
    }
    const body = (await response.json()) as {
      focusMode?: "auto" | "manual";
      lensPosition?: number;
      label?: string;
      width?: number;
      height?: number;
      focus?: { min?: number; max?: number; step?: number } | null;
      zoom?: { min?: number; max?: number; step?: number } | null;
      zoomLevel?: number;
      imageControls?: Record<string, PiCameraRangeBody>;
      exposureMode?: "auto" | "manual";
      exposureValue?: number;
      whiteBalanceMode?: "auto" | "manual";
      whiteBalanceValue?: number;
    };
    const imageControlRanges: CameraImageControlRanges = {
      exposure: parseCameraRange(body.imageControls?.exposure),
      whiteBalance: parseCameraRange(body.imageControls?.whiteBalance),
    };
    const imageControlValues: CameraImageControlValues = {
      exposure: manualPiImageControlValue(body.exposureMode, body.exposureValue),
      whiteBalance: manualPiImageControlValue(
        body.whiteBalanceMode,
        body.whiteBalanceValue,
      ),
    };
    return {
      status: "ready",
      focusMode: body.focusMode,
      lensPosition: typeof body.lensPosition === "number" ? body.lensPosition : undefined,
      label: body.label || PI_CAMERA_LABEL,
      width: body.width || PI_CAMERA_WIDTH,
      height: body.height || PI_CAMERA_HEIGHT,
      focus: parseCameraRange(body.focus),
      zoom: parseCameraRange(body.zoom),
      zoomLevel: typeof body.zoomLevel === "number" ? body.zoomLevel : undefined,
      imageControlRanges,
      imageControlValues,
    };
  } catch {
    return { status: "absent" };
  }
}

export function piCameraDevice(label: string, cameraId = PI_CAMERA_DEVICE_ID): MediaDeviceInfo {
  return {
    deviceId: cameraId,
    kind: "videoinput",
    label,
    groupId: cameraId,
    toJSON() {
      return {
        deviceId: this.deviceId,
        kind: this.kind,
        label: this.label,
        groupId: this.groupId,
      };
    },
  };
}

function copyBytes(
  buffer: Uint8Array,
  start: number,
  end?: number,
): Uint8Array<ArrayBuffer> {
  const view =
    end === undefined ? buffer.subarray(start) : buffer.subarray(start, end);
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy;
}

function takeJpeg(
  buffer: Uint8Array,
): { jpeg: Uint8Array<ArrayBuffer>; rest: Uint8Array<ArrayBuffer> } | null {
  let start = -1;
  for (let i = 0; i < buffer.length - 1; i++) {
    if (buffer[i] === 0xff && buffer[i + 1] === 0xd8) {
      start = i;
      break;
    }
  }
  if (start < 0) return null;
  for (let i = start + 2; i < buffer.length - 1; i++) {
    if (buffer[i] === 0xff && buffer[i + 1] === 0xd9) {
      return {
        jpeg: copyBytes(buffer, start, i + 2),
        rest: copyBytes(buffer, i + 2),
      };
    }
  }
  return null;
}

function createJpegCanvasStream(cameraId: string, signal?: AbortSignal) {
  const canvas = document.createElement("canvas");
  canvas.width = PI_CAMERA_WIDTH;
  canvas.height = PI_CAMERA_HEIGHT;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("camera canvas unavailable");
  const stream = canvas.captureStream(10);
  piRelayCanvases.set(stream, canvas);
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
  piRelayTracks.add(track);
  piRelayCameraIds.set(track, cameraId);
  const controller = new AbortController();
  const stop = track.stop.bind(track);
  const abort = () => track.stop();
  track.stop = () => {
    signal?.removeEventListener("abort", abort);
    controller.abort();
    stop();
  };
  signal?.addEventListener("abort", abort, { once: true });

  let pending: Uint8Array<ArrayBuffer> | null = null;
  let decoding = false;

  const decodeJpeg = async (
    jpeg: Uint8Array<ArrayBuffer>,
  ): Promise<ImageBitmap> => {
    const blob = new Blob([jpeg], { type: "image/jpeg" });
    try {
      return await createImageBitmap(blob);
    } catch {
      const url = URL.createObjectURL(blob);
      try {
        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
          const element = new Image();
          element.onload = () => resolve(element);
          element.onerror = () => reject(new Error("jpeg decode failed"));
          element.src = url;
        });
        return await createImageBitmap(image);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  };

  const drawLatest = async () => {
    if (decoding) return;
    decoding = true;
    try {
      while (pending && !controller.signal.aborted) {
        const jpeg = pending;
        pending = null;
        const bitmap = await decodeJpeg(jpeg);
        if (pending || controller.signal.aborted) {
          bitmap.close();
          continue;
        }
        if (canvas.width !== bitmap.width || canvas.height !== bitmap.height) {
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
        }
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        track.requestFrame();
      }
    } catch {
    } finally {
      decoding = false;
      if (pending && !controller.signal.aborted) void drawLatest();
    }
  };

  const pushJpeg = (jpeg: Uint8Array<ArrayBuffer>) => {
    pending = jpeg;
    void drawLatest();
  };

  return { stream, track, controller, pushJpeg };
}

export async function acquirePiRelayStream(cameraId = PI_CAMERA_DEVICE_ID, signal?: AbortSignal): Promise<MediaStream> {
  signal?.throwIfAborted();
  const { stream, track, controller, pushJpeg } = createJpegCanvasStream(cameraId, signal);

  let response: Response;
  try {
    const headers = await getAuthHeaders();
    signal?.throwIfAborted();
    response = await fetch(piCameraUrl("stream", cameraId), {
      signal: controller.signal,
      cache: "no-store",
      headers,
    });
    controller.signal.throwIfAborted();
  } catch (error) {
    track.stop();
    throw error;
  }
  if (!response.ok || !response.body) {
    track.stop();
    throw new Error("camera stream failed");
  }

  const readFrames = async (body: ReadableStream<Uint8Array>) => {
    const reader = body.getReader();
    let buffer = new Uint8Array(0);
    while (!controller.signal.aborted) {
      const { done, value } = await reader.read();
      if (done || !value) return;
      const next = new Uint8Array(buffer.length + value.length);
      next.set(buffer);
      next.set(value, buffer.length);
      buffer = next;
      let latest: Uint8Array<ArrayBuffer> | null = null;
      let parsed = takeJpeg(buffer);
      while (parsed) {
        latest = parsed.jpeg;
        buffer = parsed.rest;
        parsed = takeJpeg(buffer);
      }
      if (buffer.length > 8_000_000)
        buffer = copyBytes(buffer, buffer.length - 2);
      if (latest) pushJpeg(latest);
    }
  };

  void (async () => {
    let connected = true;
    while (!controller.signal.aborted) {
      try {
        const next = connected
          ? response
          : await fetch(piCameraUrl("stream", cameraId), {
              signal: controller.signal,
              cache: "no-store",
              headers: await getAuthHeaders(),
            });
        connected = false;
        if (!next.ok || !next.body) throw new Error("camera stream failed");
        await readFrames(next.body);
      } catch {
        if (controller.signal.aborted) return;
      }
      if (controller.signal.aborted) return;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  })();

  return stream;
}

async function linkedPiCameraSocketUrl(hostGuid: string, cameraId: string): Promise<string | null> {
  const { token, orgId } = await getRequestAuth();
  if (!token || !orgId) return null;
  const url = toWebSocketUrl(piHostCameraPath(hostGuid));
  url.searchParams.set("token", token);
  url.searchParams.set("orgId", orgId);
  url.searchParams.set(PI_HOST_CAMERA_QUALITY_PARAM, "calibration");
  const id = helperCameraId(cameraId);
  if (id) url.searchParams.set(PI_HOST_CAMERA_ID_PARAM, id);
  return url.toString();
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function acquireLinkedPiCameraStream(
  hostGuid: string,
  cameraId = PI_CAMERA_DEVICE_ID,
  signal?: AbortSignal,
): MediaStream {
  signal?.throwIfAborted();
  const { stream, track, controller, pushJpeg } = createJpegCanvasStream(cameraId, signal);
  linkedPiTracks.set(track, hostGuid);
  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let failedConnects = 0;
  controller.signal.addEventListener("abort", () => {
    clearTimeout(reconnectTimer);
    socket?.close();
  });
  const connect = async () => {
    const url = await linkedPiCameraSocketUrl(hostGuid, cameraId).catch(() => null);
    if (controller.signal.aborted || !url) return;
    const next = new WebSocket(url);
    socket = next;
    let opened = false;
    next.addEventListener("open", () => {
      opened = true;
      failedConnects = 0;
    });
    next.addEventListener("message", (event) => {
      if (typeof event.data !== "string" || controller.signal.aborted) return;
      try {
        pushJpeg(base64ToBytes(event.data));
      } catch {
        return;
      }
    });
    next.addEventListener("close", (event) => {
      if (controller.signal.aborted || socket !== next) return;
      if (!opened) failedConnects += 1;
      const delay = piHostCameraReconnectDelayMs(event.code, failedConnects);
      if (delay !== null) reconnectTimer = setTimeout(() => void connect(), delay);
    });
  };
  void connect();
  return stream;
}

export async function applyPiFocus(
  value: number | null,
  cameraId?: string | null,
  persist = true,
  linkedHostGuid?: string | null,
): Promise<void> {
  const body =
    value === null ? { mode: "auto" } : { mode: "manual", lensPosition: value };
  const response = await fetch(piCameraUrl("focus", cameraId, linkedHostGuid), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(await getAuthHeaders()),
    },
    body: JSON.stringify(persist ? body : { ...body, persist: false }),
  });
  if (!response.ok) {
    throw new Error(
      (await response.text()) || `focus helper ${response.status}`,
    );
  }
}

export async function applyPiZoom(
  value: number,
  cameraId?: string | null,
  linkedHostGuid?: string | null,
): Promise<void> {
  const response = await fetch(piCameraUrl("zoom", cameraId, linkedHostGuid), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(await getAuthHeaders()),
    },
    body: JSON.stringify({ zoomLevel: value }),
  });
  if (!response.ok) {
    throw new Error(
      (await response.text()) || `zoom helper ${response.status}`,
    );
  }
}

export function zoomRangeForTrack(track: MediaStreamTrack): CameraRange | null {
  if (isPiRelayTrack(track)) return null;
  return trackZoomRange(track);
}

export async function applyTrackFocus(
  track: MediaStreamTrack,
  value: number | null,
): Promise<void> {
  if (isPiRelayTrack(track)) {
    await applyPiFocus(value, piRelayCameraIds.get(track), true, linkedPiTracks.get(track));
    return;
  }
  await applyFocus(track, value);
}

export async function lockTrackFocus(
  track: MediaStreamTrack | undefined,
  fallback: number,
  cameraId?: string | null,
  persist = true,
): Promise<number> {
  if (!browserMustUsePiCamera() && !(track && isPiRelayTrack(track))) {
    return (track && currentFocusDistance(track)) ?? fallback;
  }
  const response = await fetch(piCameraUrl(
    "focus",
    cameraId ?? (track ? piRelayCameraIds.get(track) : undefined),
    linkedPiHostOfTrack(track),
  ), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
    body: JSON.stringify(persist ? { mode: "lock" } : { mode: "lock", persist: false }),
  });
  if (!response.ok) throw new Error("Could not lock camera focus");
  const body = await response.json() as { lensPosition?: number };
  if (typeof body.lensPosition !== "number" || !Number.isFinite(body.lensPosition)) {
    throw new Error("Camera did not return a focus position");
  }
  return body.lensPosition;
}
