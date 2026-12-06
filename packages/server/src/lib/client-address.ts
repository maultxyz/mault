import type { Context } from "hono";
import type { IncomingMessage } from "node:http";
import { PI_LINK_LOCAL_CLIENT_ADDRESS_HEADER } from "./constants/pi-hosts";
import { isLocalNetworkAddress, isLoopbackAddress } from "./pi-link-device/local-network";

export function proxiedClientAddress(c: Context): string | undefined {
  const socketAddress = (c.env as { incoming?: IncomingMessage } | undefined)?.incoming?.socket
    .remoteAddress;
  if (!socketAddress) return undefined;
  const isFromLocalProxy =
    isLoopbackAddress(socketAddress) || isLocalNetworkAddress(socketAddress);
  if (!isFromLocalProxy) return socketAddress;
  return c.req.header(PI_LINK_LOCAL_CLIENT_ADDRESS_HEADER) ?? socketAddress;
}
