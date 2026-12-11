import {
  PI_LINK_DEVICE_CALIBRATION_SEGMENT,
  PI_LINK_DEVICE_PATH,
  type PiLinkLocalCalibrationContext,
} from "@magic-vault/shared";
import { PI_LINK_LOCAL_CALIBRATION_CONTEXT_TTL_MS } from "../constants/pi-hosts";
import { PI_LINK_REQUEST_TIMEOUT_MS } from "../constants/scan-host";
import { piLinkCurrentCredential } from "./client";

export const piLinkLocalCalibrationRuntime = {
  fetch: (url: string, init: RequestInit) => fetch(url, init),
  now: () => Date.now(),
};

let cachedContext: { context: PiLinkLocalCalibrationContext | null; at: number; token: string } | null = null;
let pendingContext: Promise<PiLinkLocalCalibrationContext | null> | null = null;

function calibrationUrl(baseUrl: string, path: string): string {
  return `${baseUrl}${PI_LINK_DEVICE_PATH}${PI_LINK_DEVICE_CALIBRATION_SEGMENT}${path}`;
}

export function forgetLocalCalibrationContext() {
  cachedContext = null;
}

export async function localCalibrationContext(): Promise<PiLinkLocalCalibrationContext | null> {
  const credential = piLinkCurrentCredential();
  if (!credential) return null;
  if (
    cachedContext?.token === credential.token &&
    piLinkLocalCalibrationRuntime.now() - cachedContext.at < PI_LINK_LOCAL_CALIBRATION_CONTEXT_TTL_MS
  )
    return cachedContext.context;
  if (pendingContext) return pendingContext;
  pendingContext = (async () => {
    try {
      const response = await piLinkLocalCalibrationRuntime.fetch(calibrationUrl(credential.baseUrl, "/context"), {
        headers: { Authorization: `Bearer ${credential.token}` },
        signal: AbortSignal.timeout(PI_LINK_REQUEST_TIMEOUT_MS),
      });
      const body = response.ok
        ? ((await response.json()) as { success?: boolean; data?: PiLinkLocalCalibrationContext })
        : null;
      const context = body?.success && body.data ? body.data : null;
      cachedContext = { context, at: piLinkLocalCalibrationRuntime.now(), token: credential.token };
      return context;
    } catch {
      return cachedContext?.token === credential.token ? cachedContext.context : null;
    } finally {
      pendingContext = null;
    }
  })();
  return pendingContext;
}

export async function forwardLocalCalibrationRequest(
  method: string,
  path: string,
  body: ArrayBuffer | undefined,
  signal: AbortSignal,
): Promise<Response> {
  const credential = piLinkCurrentCredential();
  if (!credential) return Response.json({ success: false, message: "Not found." }, { status: 404 });
  const upstream = await piLinkLocalCalibrationRuntime.fetch(calibrationUrl(credential.baseUrl, path), {
    method,
    headers: { Authorization: `Bearer ${credential.token}`, "Content-Type": "application/json" },
    body: method === "GET" ? undefined : body,
    signal: AbortSignal.any([signal, AbortSignal.timeout(PI_LINK_REQUEST_TIMEOUT_MS)]),
  });
  if (method !== "GET") forgetLocalCalibrationContext();
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
}
