import { compress } from "hono/compress";
import { createMiddleware } from "hono/factory";
import { API_COMPRESSION_OFF_VALUE } from "../lib/constants/server";
import { isPiHost } from "../lib/pi-host";
import type { AppEnv } from "./auth";

const compressCompressibleResponses = compress();

export const compressResponses = createMiddleware<AppEnv>(async (c, next) => {
  let routeEncodedResponse = false;
  await compressCompressibleResponses(c, async () => {
    await next();
    routeEncodedResponse = c.res.headers.has("Content-Encoding");
  });
  if (!routeEncodedResponse && c.res.headers.has("Content-Encoding")) {
    c.res.headers.append("Vary", "Accept-Encoding");
  }
});

export function shouldCompressResponses(): boolean {
  return !isPiHost() && process.env.API_COMPRESSION !== API_COMPRESSION_OFF_VALUE;
}
