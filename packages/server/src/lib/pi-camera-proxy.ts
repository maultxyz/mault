import type { Context } from "hono";
import { PI_CAMERA_ACTIONS, PI_CAMERA_HELPER_URL } from "./constants/pi-camera";

export async function proxyPiCameraAction(c: Context, refusesChanges: () => boolean): Promise<Response> {
  const action = c.req.param("action") ?? "";
  if (!Object.prototype.hasOwnProperty.call(PI_CAMERA_ACTIONS, action)) return c.notFound();
  const method = PI_CAMERA_ACTIONS[action as keyof typeof PI_CAMERA_ACTIONS];
  if (c.req.method !== method) return c.text("Method not allowed", 405);
  if (method === "POST" && refusesChanges()) return c.text("A scan is running.", 409);
  try {
    const url = new URL(`${PI_CAMERA_HELPER_URL}/${action}`);
    const cameraId = c.req.query("cameraId");
    if (cameraId) url.searchParams.set("cameraId", cameraId);
    if (action === "frame" && c.req.query("fresh") === "1") url.searchParams.set("fresh", "1");
    const upstream = await fetch(url, {
      method,
      headers: method === "POST" ? { "Content-Type": "application/json" } : undefined,
      body: method === "POST" ? await c.req.text() : undefined,
      signal: c.req.raw.signal,
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return c.text("Camera is unavailable", 503);
  }
}
