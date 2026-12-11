import { createHmac, timingSafeEqual } from "node:crypto";
import { MANAPOOL_WEBHOOK_MAX_AGE_SECONDS, MANAPOOL_WEBHOOK_SIGNATURE_VERSION } from "../constants/manapool";
import type { ManapoolWebhookSignatureInput } from "../interfaces/manapool";

function signatureParts(header: string): Map<string, string> {
  return new Map(
    header.split(",").flatMap((part) => {
      const separator = part.indexOf("=");
      return separator > 0 ? [[part.slice(0, separator).trim(), part.slice(separator + 1).trim()] as const] : [];
    }),
  );
}

export function isValidManapoolWebhookSignature(input: ManapoolWebhookSignatureInput): boolean {
  if (!input.timestamp || !input.signature || !/^\d+$/.test(input.timestamp)) return false;
  if (Math.abs(input.nowSeconds - Number(input.timestamp)) > MANAPOOL_WEBHOOK_MAX_AGE_SECONDS) return false;
  const signed = signatureParts(input.signature).get(MANAPOOL_WEBHOOK_SIGNATURE_VERSION);
  if (!signed || !/^[0-9a-f]+$/i.test(signed)) return false;
  const expected = createHmac("sha256", input.secret)
    .update(`${MANAPOOL_WEBHOOK_SIGNATURE_VERSION}:${input.timestamp}:${input.rawBody}`)
    .digest();
  const received = Buffer.from(signed, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
