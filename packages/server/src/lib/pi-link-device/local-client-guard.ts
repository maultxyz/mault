import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import type { IncomingMessage } from "node:http";
import {
  PI_LINK_LOCAL_CLIENT_ADDRESS_HEADER,
  PI_LINK_LOCAL_CROSS_SITE_MESSAGE,
  PI_LINK_LOCAL_FORBIDDEN_MESSAGE,
  PI_LINK_LOCAL_PAGE_HOST_PATTERN,
} from "../constants/pi-hosts";
import { isLocalNetworkAddress, isLoopbackAddress } from "./local-network";

export function requestClientAddress(c: Context): string | undefined {
  const socketAddress = (c.env as { incoming?: IncomingMessage } | undefined)?.incoming?.socket
    .remoteAddress;
  if (socketAddress && !isLoopbackAddress(socketAddress)) return socketAddress;
  return c.req.header(PI_LINK_LOCAL_CLIENT_ADDRESS_HEADER) ?? socketAddress;
}

function originHostname(origin: string | undefined): string | null {
  if (!origin) return null;
  try {
    return new URL(origin).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function hostnameOf(host: string): string {
  return host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.split(":")[0];
}

export function isSameSiteLocalRequest(
  method: string,
  headers: { host?: string; origin?: string; upgrade?: string; secFetchSite?: string },
): boolean {
  const host = headers.host?.toLowerCase();
  if (!host || !PI_LINK_LOCAL_PAGE_HOST_PATTERN.test(host)) return false;
  const needsOrigin = method !== "GET" || headers.upgrade?.toLowerCase() === "websocket";
  if (!needsOrigin) return true;
  const fromOrigin = originHostname(headers.origin);
  if (fromOrigin) return fromOrigin === hostnameOf(host);
  return headers.secFetchSite === "same-origin";
}

export const requireLocalNetworkClient = createMiddleware(async (c, next) => {
  if (!isLocalNetworkAddress(requestClientAddress(c)))
    return c.json({ success: false, message: PI_LINK_LOCAL_FORBIDDEN_MESSAGE }, 403);
  const sameSite = isSameSiteLocalRequest(c.req.method, {
    host: c.req.header("Host"),
    origin: c.req.header("Origin"),
    upgrade: c.req.header("Upgrade"),
    secFetchSite: c.req.header("Sec-Fetch-Site"),
  });
  if (!sameSite) return c.json({ success: false, message: PI_LINK_LOCAL_CROSS_SITE_MESSAGE }, 403);
  await next();
});
