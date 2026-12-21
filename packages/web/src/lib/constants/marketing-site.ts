import { runtimeEnv } from "@/lib/runtime-env";

export const MARKETING_PAGES_HIDDEN = runtimeEnv("VITE_MARKETING_PAGES") === "false";
