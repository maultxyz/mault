import type { Context } from "hono";
import { isIPv6 } from "node:net";
import { VISITOR_IPV6_NETWORK_GROUPS } from "./constants/rate-limit";

function ipv6NetworkOf(address: string): string {
  const [head, tail] = address.split("::");
  const headGroups = head ? head.split(":") : [];
  const tailGroups = tail ? tail.split(":") : [];
  const missingGroups =
    tail === undefined ? 0 : Math.max(8 - headGroups.length - tailGroups.length, 0);
  return [...headGroups, ...Array<string>(missingGroups).fill("0"), ...tailGroups]
    .slice(0, VISITOR_IPV6_NETWORK_GROUPS)
    .map((group) => group.toLowerCase().replace(/^0+(?=.)/, ""))
    .join(":");
}

export function visitorAddressKey(c: Context): string | null {
  const headerName = process.env.VISITOR_ADDRESS_HEADER;
  const address = headerName ? c.req.header(headerName)?.trim() : undefined;
  if (!address) return null;
  return isIPv6(address) && !address.includes(".") ? ipv6NetworkOf(address) : address;
}
