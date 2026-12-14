import type { Context } from "hono";
import { optionalVerifiedUserId } from "../../lib/optional-auth";
import { customerTokenVerifier } from "../../lib/storefront-auth";
import { verifyHardwareClientToken, type AppEnv } from "../../middleware/auth";

export function requestGuestUserId(c: Context<AppEnv>): Promise<string | null> {
  return optionalVerifiedUserId(
    c.req.header("Authorization"),
    customerTokenVerifier(c, verifyHardwareClientToken),
  );
}
