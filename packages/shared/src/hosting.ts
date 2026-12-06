import { MAULT_HOSTING_MODES } from "./constants/hosting.constant";
import type { MaultHosting } from "./interfaces/hosting.interface";

function isMaultHosting(value: string): value is MaultHosting {
  return (MAULT_HOSTING_MODES as readonly string[]).includes(value);
}

export function resolveMaultHosting(
  configuredHosting: string | undefined,
  authProvider: string | undefined,
): MaultHosting {
  const trimmedHosting = configuredHosting?.trim();
  if (!trimmedHosting) return authProvider === "local" ? "self" : "hosted";
  if (isMaultHosting(trimmedHosting)) return trimmedHosting;
  throw new Error(`MAULT_HOSTING must be "hosted" or "self", got "${trimmedHosting}".`);
}
