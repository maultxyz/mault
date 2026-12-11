import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  PI_LINK_PUBLIC_SETUP_CODES_PATH,
  PI_SETUP_INSTALL_ID_PATTERN,
  isPiSetupCode,
  normalizePiSetupCode,
  type PiLinkSetupCodeRedeemed,
} from "@magic-vault/shared";
import {
  PI_SETUP_CODE_FILE,
  PI_SETUP_CODE_REDEEM_RETRY_MAX_MS,
  PI_SETUP_CODE_REDEEM_RETRY_MIN_MS,
  PI_SETUP_INSTALL_ID_BYTES,
  PI_SETUP_INSTALL_ID_FILE,
} from "../constants/pi-hosts";
import { PI_LINK_REQUEST_TIMEOUT_MS } from "../constants/scan-host";
import type { PiLinkDeviceCredential } from "../interfaces/pi-hosts";
import { maultStateDirectory } from "../mault-state-directory";

export const piSetupCodeRuntime = {
  codePath: () => PI_SETUP_CODE_FILE,
  installIdPath: () => join(maultStateDirectory(), PI_SETUP_INSTALL_ID_FILE),
  fetch: (input: string, init?: RequestInit) => fetch(input, init),
  wait: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
};

export async function readPiSetupCode(): Promise<string | null> {
  const text = await readFile(piSetupCodeRuntime.codePath(), "utf8").catch(() => "");
  const code = normalizePiSetupCode(text.trim());
  return isPiSetupCode(code) ? code : null;
}

export async function piSetupInstallId(): Promise<string> {
  const path = piSetupCodeRuntime.installIdPath();
  const saved = (await readFile(path, "utf8").catch(() => "")).trim();
  if (PI_SETUP_INSTALL_ID_PATTERN.test(saved)) return saved;
  const installId = randomBytes(PI_SETUP_INSTALL_ID_BYTES).toString("base64url");
  await mkdir(maultStateDirectory(), { recursive: true, mode: 0o700 });
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporary, installId, { mode: 0o600, flush: true });
  await rename(temporary, path);
  return installId;
}

async function requestRedemption(
  baseUrl: string,
  code: string,
  installId: string,
): Promise<PiLinkSetupCodeRedeemed | "refused" | "retry"> {
  const response = await piSetupCodeRuntime
    .fetch(`${baseUrl}${PI_LINK_PUBLIC_SETUP_CODES_PATH}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, installId }),
      signal: AbortSignal.timeout(PI_LINK_REQUEST_TIMEOUT_MS),
    })
    .catch(() => null);
  if (!response) return "retry";
  if (response.status === 400 || response.status === 404) return "refused";
  if (!response.ok) return "retry";
  const body = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: PiLinkSetupCodeRedeemed;
  } | null;
  return body?.success && body.data ? body.data : "retry";
}

export async function linkWithPiSetupCode(baseUrl: string): Promise<PiLinkDeviceCredential | null> {
  const code = await readPiSetupCode();
  if (!code) return null;
  const installId = await piSetupInstallId();
  let retryDelay = PI_SETUP_CODE_REDEEM_RETRY_MIN_MS;
  for (;;) {
    const result = await requestRedemption(baseUrl, code, installId);
    if (result === "refused") {
      console.warn("[pi-link] The setup code was not accepted. Showing a link code instead.");
      return null;
    }
    if (result !== "retry") return { baseUrl, ...result };
    await piSetupCodeRuntime.wait(retryDelay);
    retryDelay = Math.min(retryDelay * 2, PI_SETUP_CODE_REDEEM_RETRY_MAX_MS);
  }
}
