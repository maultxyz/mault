import assert from "node:assert/strict";
import { test } from "node:test";
import { parseArguments } from "../src/lib/arguments";
import { buildComposeOverride, composeSourceUrl } from "../src/lib/compose-files";
import {
  dataSectionsSummary,
  disabledDataSectionKeys,
  lastJsonLine,
} from "../src/lib/data-sections";
import { composeProjectName } from "../src/lib/docker";
import { buildEnvValues, parseEnvFile, serializeEnvFile } from "../src/lib/env-file";
import { featureFlagChoices, featureFlagsSummary } from "../src/lib/feature-flags";
import type { InstallConfig } from "../src/lib/interfaces/install";
import { senderAddress } from "../src/lib/prompt";

const config: InstallConfig = {
  imageTag: "latest",
  database: "local",
  access: "network",
  publicUrl: "http://192.168.1.20:8080",
  httpPort: 8080,
  domain: null,
  inviteOnlySignUp: false,
  dailyJobs: true,
  dailyJobsHour: 4,
  timeZone: "America/Chicago",
};

let counter = 0;
const fakeRandomHex = (bytes: number) => String(++counter).padStart(bytes * 2, "0");

test("parses commands, folders and tags", () => {
  assert.deepEqual(parseArguments([]).command, "setup");
  const parsed = parseArguments(["catalogs", "update", "--dir", "C:/mault", "--tag=v1.2.3", "--help"]);
  assert.equal(parsed.command, "catalogs");
  assert.deepEqual(parsed.options, { directory: "C:/mault", imageTag: "v1.2.3", args: ["update"] });
  assert.ok(parsed.flags.has("--help"));
});

test("env files round trip, including values that need quotes", () => {
  const values = new Map([
    ["DATABASE_URL", "postgresql://u:p@host/db?sslmode=require&x=1"],
    ["DISCORD_BOT_TOKEN", "abc def#1"],
    ["QUOTE", "it's \"here\""],
    ["EMPTY", ""],
  ]);
  assert.deepEqual(parseEnvFile(serializeEnvFile(values)), values);
  assert.deepEqual(parseEnvFile("# c\r\nA=1\r\nB='x y'\r\n"), new Map([["A", "1"], ["B", "x y"]]));
});

test("secrets are generated once and kept on reruns", () => {
  const first = buildEnvValues({ config, neon: null, discord: null, email: null }, new Map(), fakeRandomHex);
  assert.equal(first.get("POSTGRES_PASSWORD")?.length, 64);
  assert.match(first.get("CARD_API_USER_AGENT") ?? "", /^MaultSelfHosted-\d{8}\/1\.0$/);
  assert.equal(first.get("AUTH_PROVIDER"), "local");
  assert.equal(first.get("MAULT_HOSTING"), "self");
  const second = buildEnvValues(
    { config: { ...config, inviteOnlySignUp: true }, neon: null, discord: null, email: null },
    new Map([...first, ["CUSTOM", "kept"]]),
    fakeRandomHex,
  );
  assert.equal(second.get("POSTGRES_PASSWORD"), first.get("POSTGRES_PASSWORD"));
  assert.equal(second.get("CUSTOM"), "kept");
  assert.equal(second.get("LOCAL_AUTH_INVITE_ONLY_SIGN_UP"), "true");
});

test("neon settings are written and removed when switching back", () => {
  const neon = {
    databaseUrl: "postgresql://n/db",
    authUrl: "https://auth.neon",
    dataApiUrl: "https://data.neon",
  };
  const withNeon = buildEnvValues(
    { config: { ...config, database: "neon", inviteOnlySignUp: true }, neon, discord: null, email: null },
    new Map(),
    fakeRandomHex,
  );
  assert.equal(withNeon.get("DATABASE_URL"), neon.databaseUrl);
  assert.equal(withNeon.get("VITE_NEON_AUTH_URL"), neon.authUrl);
  assert.equal(withNeon.get("DATABASE_SSL"), "true");
  assert.equal(withNeon.get("LOCAL_AUTH_INVITE_ONLY_SIGN_UP"), "false");
  const local = buildEnvValues({ config, neon: null, discord: null, email: null }, withNeon, fakeRandomHex);
  assert.equal(local.has("DATABASE_URL"), false);
  assert.equal(local.has("NEON_AUTH_URL"), false);
  assert.equal(local.get("DATABASE_SSL"), "false");
});

test("the override publishes the right port for each way in", () => {
  const network = buildComposeOverride(config);
  assert.match(network, /- "8080:80"/);
  assert.match(network, /run-daily-jobs\.js/);
  assert.match(network, /TZ: "America\/Chicago"/);
  assert.doesNotMatch(network, /caddy/);

  const proxy = buildComposeOverride({ ...config, access: "proxy", httpPort: 3000, dailyJobs: false });
  assert.match(proxy, /- "127\.0\.0\.1:3000:80"/);
  assert.doesNotMatch(proxy, /jobs:/);

  const domain = buildComposeOverride({ ...config, access: "domain", domain: "mault.example.com" });
  assert.doesNotMatch(domain, /^ {2}web:$/m);
  assert.match(domain, /"--from", "mault\.example\.com", "--to", "web:80"/);
  assert.match(domain, /caddy-data:/);
});

test("the override keeps the Discord bot and shortener from starting unless the bot is on", () => {
  const withoutBot = buildComposeOverride(config);
  assert.match(withoutBot, /^ {2}bot:\n {4}profiles: \["switched-off"\]$/m);
  assert.match(withoutBot, /^ {2}shortener:\n {4}profiles: \["switched-off"\]$/m);

  const withBot = buildComposeOverride({ ...config, discordBot: true });
  assert.doesNotMatch(withBot, /^ {2}bot:$/m);
  assert.match(withBot, /^ {2}shortener:$/m);
});

test("compose files come from master for moving tags and from the tag otherwise", () => {
  assert.equal(
    composeSourceUrl("latest"),
    "https://raw.githubusercontent.com/maultxyz/mault/master/docker-compose-coolify.yml",
  );
  assert.match(composeSourceUrl("v1.2.3"), /\/mault\/v1\.2\.3\/docker-compose-coolify\.yml$/);
});

test("data section choices are read from the script output and summarized", () => {
  const output = "[server] starting\n{\"changed\":true,\"dataSections\":{\"scanPhotos\":false,\"priceHistory\":true}}\n";
  const result = lastJsonLine(output) as { dataSections: Record<string, boolean> };
  assert.deepEqual(disabledDataSectionKeys(result.dataSections), ["scanPhotos"]);
  assert.equal(dataSectionsSummary([]), "everything");
  assert.equal(
    dataSectionsSummary(["priceHistory", "scanPhotos"]),
    "everything except scan photos, price history",
  );
  assert.throws(() => lastJsonLine("no json here"));
});

test("the public website is off unless chosen", () => {
  const off = buildEnvValues({ config, neon: null, discord: null, email: null }, new Map(), fakeRandomHex);
  assert.equal(off.get("VITE_MARKETING_PAGES"), "false");
  const on = buildEnvValues({ config: { ...config, marketingPages: true }, neon: null, discord: null, email: null }, off, fakeRandomHex);
  assert.equal(on.get("VITE_MARKETING_PAGES"), "true");
});

test("Resend settings are written and removed when email is turned off", () => {
  const email = { resendApiKey: "re_123", fromAddress: "Mault <mault@example.com>" };
  const on = buildEnvValues({ config, neon: null, discord: null, email }, new Map(), fakeRandomHex);
  assert.equal(on.get("RESEND_API_KEY"), "re_123");
  assert.equal(on.get("RESEND_FROM_EMAIL"), "Mault <mault@example.com>");
  const off = buildEnvValues({ config, neon: null, discord: null, email: null }, on, fakeRandomHex);
  assert.equal(off.has("RESEND_API_KEY"), false);
  assert.equal(off.has("RESEND_FROM_EMAIL"), false);
  assert.equal(parseEnvFile(serializeEnvFile(on)).get("RESEND_FROM_EMAIL"), "Mault <mault@example.com>");

  assert.equal(senderAddress("mault@example.com"), undefined);
  assert.equal(senderAddress("Mault <mault@example.com>"), undefined);
  assert.notEqual(senderAddress("mault"), undefined);
  assert.notEqual(senderAddress("Mault <mault>"), undefined);
});

test("names the Compose project the way docker compose does, so leftover volumes are found", () => {
  assert.equal(composeProjectName("/home/me/Mault Test"), "maulttest");
  assert.equal(composeProjectName("/srv/mault-test/"), "mault-test");
  assert.equal(composeProjectName("./.mault_1"), "mault_1");
});

test("offers every feature flag by its admin name, except ones other questions set", () => {
  const choices = featureFlagChoices(["sorterLeds", "dataSectionSwitches", "scanPile", "notInTheLocale"]);
  assert.deepEqual(
    choices.map(({ key }) => key).sort(),
    ["notInTheLocale", "scanPile", "sorterLeds"],
  );
  assert.equal(choices.find(({ key }) => key === "notInTheLocale")?.label, "notInTheLocale");
  assert.ok(
    choices
      .filter(({ key }) => key !== "notInTheLocale")
      .every(({ key, label, hint }) => label !== key && hint.length > 0 && hint.length <= 110),
  );
  assert.equal(featureFlagsSummary([], 104), "all on");
  assert.equal(featureFlagsSummary(["scanPile", "sorterLeds"], 104), "102 of 104 on");
});
