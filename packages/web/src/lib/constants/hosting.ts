import { resolveMaultHosting } from "@magic-vault/shared";
import { AUTH_PROVIDER } from "@/lib/constants/auth";
import { runtimeEnv } from "@/lib/runtime-env";

export const MAULT_HOSTING = resolveMaultHosting(runtimeEnv("VITE_MAULT_HOSTING"), AUTH_PROVIDER);

export const IS_HOSTED_INSTANCE = MAULT_HOSTING === "hosted";
