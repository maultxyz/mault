import { resolveMaultHosting } from "@magic-vault/shared";

export function isHostedInstance(): boolean {
  return resolveMaultHosting(process.env.MAULT_HOSTING, process.env.AUTH_PROVIDER) === "hosted";
}
