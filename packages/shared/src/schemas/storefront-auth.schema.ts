import { z } from "zod";
import {
  STOREFRONT_AUTH_CODE_CHALLENGE_PATTERN,
  STOREFRONT_AUTH_CODE_MAX_LENGTH,
  STOREFRONT_AUTH_CODE_VERIFIER_PATTERN,
} from "../constants/storefront-auth.constant";
import { storefrontOriginHostname } from "../storefront-auth";

export const storefrontAuthCodeRequestSchema = z.object({
  origin: z.string().refine((origin) => storefrontOriginHostname(origin) !== null),
  codeChallenge: z.string().regex(STOREFRONT_AUTH_CODE_CHALLENGE_PATTERN),
});

export const storefrontAuthSessionRequestSchema = z.object({
  code: z.string().min(1).max(STOREFRONT_AUTH_CODE_MAX_LENGTH),
  codeVerifier: z.string().regex(STOREFRONT_AUTH_CODE_VERIFIER_PATTERN),
});
