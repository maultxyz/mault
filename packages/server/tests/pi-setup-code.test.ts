import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  buildPiSetupConfigFile,
  formatPiSetupCode,
  isPiSetupCode,
  isUnknownPiHostStatusEvent,
  normalizePiSetupCode,
  piHostSetupFormSchema,
  piHostsAddedSince,
  piSetupImageUrl,
  PI_SETUP_CODE_LENGTH,
  PI_SETUP_DEV_IMAGE_URL,
  PI_SETUP_IMAGE_URL,
  PI_SETUP_INSTALL_ID_PATTERN,
} from "@magic-vault/shared";
import { PI_SETUP_CODE_REDEEM_RETRY_MS } from "../src/lib/constants/pi-hosts";
import {
  canRetryPiSetupCodeRedemption,
  generatePiSetupCode,
  hashPiLinkSecret,
} from "../src/lib/pi-hosts";
import { linkWithPiSetupCode, piSetupCodeRuntime } from "../src/lib/pi-link-device/setup-code";

const baseUrl = "https://mault.example/api";
const redeemed = { token: "mvpi_token", orgId: "org-1", hostGuid: "host-1", hostName: "Bench Pi" };

async function useSetupCodeFiles(code: string | null) {
  const directory = await mkdtemp(join(tmpdir(), "mault-setup-code-"));
  const codePath = join(directory, "setup-code");
  if (code !== null) await writeFile(codePath, `${code}\n`);
  piSetupCodeRuntime.codePath = () => codePath;
  piSetupCodeRuntime.installIdPath = () => join(directory, "install-id");
  piSetupCodeRuntime.wait = async () => {};
  return directory;
}

function scriptRedemption(responses: (() => Response | Promise<Response>)[]) {
  const requests: { url: string; body: { code: string; installId: string } }[] = [];
  piSetupCodeRuntime.fetch = async (url, init) => {
    requests.push({ url, body: JSON.parse(init!.body as string) });
    const next = responses.shift();
    if (!next) throw new Error(`Unexpected request to ${url}`);
    return next();
  };
  return requests;
}

const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status });

test("dev.mault.xyz offers the dev SD image and every other host the release image", () => {
  assert.equal(piSetupImageUrl("dev.mault.xyz"), PI_SETUP_DEV_IMAGE_URL);
  assert.equal(piSetupImageUrl("DEV.MAULT.XYZ"), PI_SETUP_DEV_IMAGE_URL);
  assert.equal(piSetupImageUrl("mault.xyz"), PI_SETUP_IMAGE_URL);
  assert.equal(piSetupImageUrl("localhost"), PI_SETUP_IMAGE_URL);
});

test("setup codes are 12 characters, typed in any case with dashes or spaces", () => {
  const code = generatePiSetupCode();
  assert.equal(code.length, PI_SETUP_CODE_LENGTH);
  assert.ok(isPiSetupCode(code));
  assert.equal(formatPiSetupCode("ABCDEFGHJKLM"), "ABCD-EFGH-JKLM");
  assert.equal(normalizePiSetupCode(" abcd-efgh jklm "), "ABCDEFGHJKLM");
  assert.ok(isPiSetupCode("abcd-efgh-jklm"));
  assert.equal(isPiSetupCode("ABCD-EFGH"), false);
  assert.equal(isPiSetupCode("ABCD-EFGH-JKL0"), false);
});

test("a used setup code is handed out again only to the same install within the retry window", () => {
  const usedAt = new Date("2026-12-11T10:00:00Z");
  const installIdHash = hashPiLinkSecret("install-a");
  const used = { usedAt, installIdHash, piHostId: 7 };
  const soon = new Date(usedAt.getTime() + 60_000);
  assert.equal(canRetryPiSetupCodeRedemption(used, installIdHash, soon), true);
  assert.equal(canRetryPiSetupCodeRedemption(used, hashPiLinkSecret("install-b"), soon), false);
  assert.equal(
    canRetryPiSetupCodeRedemption(used, installIdHash, new Date(usedAt.getTime() + PI_SETUP_CODE_REDEEM_RETRY_MS)),
    false,
  );
  assert.equal(canRetryPiSetupCodeRedemption({ ...used, usedAt: null }, installIdHash, soon), false);
  assert.equal(canRetryPiSetupCodeRedemption({ ...used, piHostId: null }, installIdHash, soon), false);
});

test("without a setup code file the Pi falls back to a link code", async () => {
  await useSetupCodeFiles(null);
  const requests = scriptRedemption([]);
  assert.equal(await linkWithPiSetupCode(baseUrl), null);
  assert.equal(requests.length, 0);
});

test("the Pi redeems its setup code with a stable install id and retries when offline", async () => {
  const directory = await useSetupCodeFiles("abcd-efgh-jklm");
  const requests = scriptRedemption([
    () => Promise.reject(new Error("offline")),
    json({ success: false }, 503),
    json({ success: true, data: redeemed }),
  ]);
  const credential = await linkWithPiSetupCode(baseUrl);
  assert.deepEqual(credential, { baseUrl, ...redeemed });
  assert.equal(requests.length, 3);
  assert.equal(requests[0].url, `${baseUrl}/public/pi-link/setup-codes`);
  assert.equal(requests[0].body.code, "ABCDEFGHJKLM");
  assert.ok(PI_SETUP_INSTALL_ID_PATTERN.test(requests[0].body.installId));
  assert.ok(requests.every((request) => request.body.installId === requests[0].body.installId));
  assert.equal((await readFile(join(directory, "install-id"), "utf8")).trim(), requests[0].body.installId);
});

test("a refused setup code falls back to a link code", async () => {
  await useSetupCodeFiles("ABCD-EFGH-JKLM");
  scriptRedemption([json({ success: false, message: "used" }, 404)]);
  assert.equal(await linkWithPiSetupCode(baseUrl), null);
});

test("the setup file carries the code and Wi-Fi in the keys the board reads", () => {
  const file = buildPiSetupConfigFile({
    setupCode: "ABCDEFGHJKLM",
    wifiName: "Home # 5G",
    wifiPassword: "pass word#1",
    wifiCountry: "DE",
  });
  const lines = file.split("\n");
  assert.ok(lines.includes("hosting=mault.xyz"));
  assert.ok(lines.includes("setup_code=ABCD-EFGH-JKLM"));
  assert.ok(lines.includes("wifi_name=Home # 5G"));
  assert.ok(lines.includes("wifi_password=pass word#1"));
  assert.ok(lines.includes("wifi_country=DE"));
  assert.ok(lines.includes("# Status: not applied yet"));
  const wired = buildPiSetupConfigFile({ setupCode: "ABCDEFGHJKLM", wifiName: "", wifiPassword: "x", wifiCountry: "US" });
  assert.ok(wired.split("\n").includes("wifi_password="));
});

test("the setup form needs a network name when a password is given and a two-letter country", () => {
  const valid = piHostSetupFormSchema.safeParse({ name: "Bench", wifiName: "Home", wifiPassword: "12345678", wifiCountry: "de" });
  assert.ok(valid.success);
  assert.equal(valid.data.wifiCountry, "DE");
  assert.ok(piHostSetupFormSchema.safeParse({ name: "Bench", wifiName: "", wifiPassword: "", wifiCountry: "US" }).success);
  const missingName = piHostSetupFormSchema.safeParse({ name: "Bench", wifiName: "", wifiPassword: "12345678", wifiCountry: "US" });
  assert.equal(missingName.success, false);
  assert.equal(missingName.error?.issues[0].path[0], "wifiName");
  assert.equal(piHostSetupFormSchema.safeParse({ name: "Bench", wifiName: "Home", wifiPassword: "short", wifiCountry: "US" }).success, false);
  const missingPassword = piHostSetupFormSchema.safeParse({ name: "Bench", wifiName: "Home", wifiPassword: "", wifiCountry: "US" });
  assert.equal(missingPassword.error?.issues[0].path[0], "wifiPassword");
  assert.equal(piHostSetupFormSchema.safeParse({ name: "Bench", wifiName: "", wifiPassword: "", wifiCountry: "USA" }).success, false);
});

test("a status event for a Pi the list doesn't have yet asks for a new list", () => {
  const hosts = [{ guid: "a" }, { guid: "b" }];
  assert.equal(isUnknownPiHostStatusEvent(hosts, { hostGuid: "a" }), false);
  assert.equal(isUnknownPiHostStatusEvent(hosts, { hostGuid: "c" }), true);
  assert.deepEqual(piHostsAddedSince([...hosts, { guid: "c" }], new Set(["a", "b"])), ["c"]);
});
