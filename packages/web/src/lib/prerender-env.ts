import { AUTH_PROVIDER } from "@/lib/constants/auth";
import { BUILD_SETUP_PARAMS } from "@/lib/constants/build";
import { MAULT_HOSTING } from "@/lib/constants/hosting";

export function prerenderEnvSignature(): string {
  return JSON.stringify([AUTH_PROVIDER, MAULT_HOSTING]);
}

export function searchChangesPrerenderedPage(search: string): boolean {
  const params = new URLSearchParams(search);
  return Object.values(BUILD_SETUP_PARAMS).some((name) => params.has(name));
}
