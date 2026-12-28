import { createOwnAuth } from "own-auth";
import { createPostgresAuthStorage } from "own-auth/postgres";
import { pool } from "../db";
import { LOCAL_SESSION_IDLE_LIFETIME_MS, LOCAL_SESSION_LIFETIME_MS } from "../lib/constants/auth";
import { LocalEmailProvider } from "./local-email-provider";
import { getOwnAuthRateLimitStore } from "./own-auth-rate-limits";

let instance: ReturnType<typeof createOwnAuth> | undefined;

export function getOwnAuth() {
  if (!instance) {
    instance = createOwnAuth({
      storage: createPostgresAuthStorage(pool),
      rateLimitStore: getOwnAuthRateLimitStore(),

      tokenPepper: process.env.OWN_AUTH_TOKEN_PEPPER,
      session: {
        ttlMs: LOCAL_SESSION_LIFETIME_MS,
        idleTtlMs: LOCAL_SESSION_IDLE_LIFETIME_MS,
      },
      emailProvider: new LocalEmailProvider(),
    });
  }
  return instance;
}
