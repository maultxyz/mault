import { monitorEventLoopDelay } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";

const HIGHEST_ALLOWED_USERS = 2_000;
const STREAMS_PER_ACCOUNT_MAX = 20;
const JOIN_WINDOW_SHARE = 0.3;
const REQUEST_TIMEOUT_MS = 30_000;
const TOKEN_EXPIRY_MARGIN_MS = 30_000;
const STOP_CHECK_INTERVAL_MS = 2_000;
const STOP_MIN_REQUESTS = 40;
const RELOAD_CHANCE = 0.1;
const BUSY_CLIENT_DELAY_MS = 200;

const SHELL_PATHS = [
  "/feature-flags",
  "/org-settings",
  "/bins",
  "/preset-workflows",
  "/storage-locations",
  "/trade-offers?status=pending",
  "/business/settings",
  "/business/intake/open",
  "/business/reservations?view=active",
  "/billing",
];
const SORTER_RESOURCES = ["feeder", "modules", "bin-heights", "bin-routes"];

const USAGE = `Read-only load test for a development instance.

  LOAD_TEST_TOKENS=<token,token> LOAD_TEST_ORG_IDS=<org,org> node scripts/load-test.mjs --url=https://dev.example.com

  --url            Address of the web app (required). Production versions are refused.
  --steps          Users online in each step (default 10,25,50,100,200; at most ${HIGHEST_ALLOWED_USERS})
  --step-seconds   Length of each step (default 40)
  --think-seconds  Shortest and longest pause between a user's pages (default 5,15)
  --max-errors     Stop when more than this percentage of a step's requests fail (default 5)
  --max-p95-ms     Stop when 95% of a step's requests take longer than this (default 5000)
  --no-api-prefix  The address is the API itself, without /api in front

Each account keeps at most ${STREAMS_PER_ACCOUNT_MAX} live streams open, so pass more tokens for more streams.
Press Ctrl+C to stop at any time.`;

class LoadTestRefusal extends Error {}

function fail(message) {
  throw new LoadTestRefusal(message);
}

process.once("uncaughtException", (error) => {
  console.error(error instanceof LoadTestRefusal ? error.message : error);
  process.exitCode = 1;
});

function readNumbers(name, value, { min, max = Infinity }) {
  const numbers = value.split(",").map(Number);
  if (numbers.some((number) => !Number.isFinite(number) || number < min || number > max)) {
    fail(`--${name} takes numbers from ${min}${max === Infinity ? "" : ` to ${max}`}, got "${value}".`);
  }
  return numbers;
}

function readSecretList(name) {
  const values = (process.env[name] ?? "").split(",").map((value) => value.trim()).filter(Boolean);
  if (values.length === 0) fail(`${name} is not set.\n\n${USAGE}`);
  return [...new Set(values)];
}

function readOptions() {
  let values;
  try {
    ({ values } = parseArgs({
      options: {
        url: { type: "string" },
        steps: { type: "string", default: "10,25,50,100,200" },
        "step-seconds": { type: "string", default: "40" },
        "think-seconds": { type: "string", default: "5,15" },
        "max-errors": { type: "string", default: "5" },
        "max-p95-ms": { type: "string", default: "5000" },
        "no-api-prefix": { type: "boolean", default: false },
        help: { type: "boolean", default: false },
      },
    }));
  } catch (error) {
    fail(`${error.message}\n\n${USAGE}`);
  }
  if (values.help) {
    console.log(USAGE);
    process.exit(0);
  }
  if (!values.url || !URL.canParse(values.url)) fail(USAGE);
  const steps = readNumbers("steps", values.steps, { min: 1, max: HIGHEST_ALLOWED_USERS });
  const thinkSeconds = readNumbers("think-seconds", values["think-seconds"], { min: 1 });
  if (steps.some((users, index) => !Number.isInteger(users) || users < (steps[index - 1] ?? 0))) {
    fail("--steps takes whole numbers that never go down.");
  }
  if (thinkSeconds.length !== 2 || thinkSeconds[0] > thinkSeconds[1]) fail("--think-seconds takes two numbers, shortest first.");
  const url = new URL(values.url);
  return {
    isLocal: ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname),
    apiBase: `${url.origin}${values["no-api-prefix"] ? "" : "/api"}`,
    steps,
    thinkSeconds,
    stepMs: readNumbers("step-seconds", values["step-seconds"], { min: 5 })[0] * 1000,
    maxErrorShare: readNumbers("max-errors", values["max-errors"], { min: 0, max: 100 })[0] / 100,
    maxP95Ms: readNumbers("max-p95-ms", values["max-p95-ms"], { min: 1 })[0],
  };
}

function tokenExpiresAt(token) {
  try {
    const { exp } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    return typeof exp === "number" ? exp * 1000 : Infinity;
  } catch {
    return Infinity;
  }
}

function percentile(sortedValues, share) {
  return sortedValues[Math.min(sortedValues.length - 1, Math.floor(sortedValues.length * share))] ?? 0;
}

function summarize(samples) {
  const durations = samples.map((sample) => sample.ms).sort((a, b) => a - b);
  return {
    count: samples.length,
    errorShare: samples.length === 0 ? 0 : samples.filter((sample) => sample.error).length / samples.length,
    median: percentile(durations, 0.5),
    p95: percentile(durations, 0.95),
    slowest: durations.at(-1) ?? 0,
  };
}

const options = readOptions();
const tokens = readSecretList("LOAD_TEST_TOKENS");
const orgIds = readSecretList("LOAD_TEST_ORG_IDS");
const stop = new AbortController();
const streams = { open: 0, refused: 0, dropped: 0, byToken: new Map() };
let samples = [];
let usersOnline = 0;

process.once("SIGINT", () => {
  console.log("\nStopping. Press Ctrl+C again to quit at once.");
  stop.abort("stopped by you");
  process.once("SIGINT", () => process.exit(130));
});

function authHeaders({ token, orgId }) {
  return { Authorization: `Bearer ${token}`, "X-Org-Id": orgId };
}

async function get(account, page, path) {
  const startedAt = performance.now();
  let error = null;
  let result = null;
  try {
    const response = await fetch(`${options.apiBase}${path}`, {
      headers: authHeaders(account),
      redirect: "error",
      signal: AbortSignal.any([stop.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    });
    const text = await response.text();
    if (response.ok) result = JSON.parse(text);
    else error = `HTTP ${response.status}`;
  } catch (cause) {
    if (stop.signal.aborted) return null;
    error = cause.name === "TimeoutError" ? "timeout" : (cause.cause?.code ?? cause.name);
  }
  samples.push({ page, path: path.split("?")[0].replace(/[0-9a-f-]{36}/, ":id"), ms: performance.now() - startedAt, error });
  return result;
}

async function holdStream(account) {
  const openForToken = streams.byToken.get(account.token) ?? 0;
  if (openForToken >= STREAMS_PER_ACCOUNT_MAX) return;
  streams.byToken.set(account.token, openForToken + 1);
  const params = new URLSearchParams({ token: account.token, orgId: account.orgId });
  let isOpen = false;
  try {
    const response = await fetch(`${options.apiBase}/stream?${params}`, { redirect: "error", signal: stop.signal });
    if (!response.ok) {
      streams.refused++;
      await response.body?.cancel();
      return;
    }
    isOpen = true;
    streams.open++;
    const reader = response.body.getReader();
    while (!(await reader.read()).done);
    if (!stop.signal.aborted) streams.dropped++;
  } catch {
    if (!stop.signal.aborted) {
      if (isOpen) streams.dropped++;
      else streams.refused++;
    }
  } finally {
    if (isOpen) streams.open--;
    streams.byToken.set(account.token, streams.byToken.get(account.token) - 1);
  }
}

async function openApp(account) {
  await Promise.all([get(account, "app start", "/public/version"), get(account, "app start", "/games")]);
  const [collections, devices] = await Promise.all([
    get(account, "app start", "/collections"),
    get(account, "app start", "/devices"),
    ...SHELL_PATHS.map((path) => get(account, "app start", path)),
    get(account, "app start", "/overview"),
    get(account, "app start", "/overview/widgets?includeCollectionSummaries=false"),
  ]);
  const deviceGuids = (devices?.data ?? []).map((device) => device.guid);
  const sorterPaths = deviceGuids.length === 1 ? SORTER_RESOURCES.map((resource) => `/devices/${deviceGuids[0]}/${resource}`) : [];
  await Promise.all([
    ...sorterPaths.map((path) => get(account, "app start", path)),
    get(account, "app start", "/announcements/active"),
    get(account, "app start", "/feature-highlights"),
    get(account, "app start", "/card-reservations/mine"),
    get(account, "app start", "/trade-offers/outgoing"),
  ]);
  return (collections?.data ?? []).map((collection) => collection.guid);
}

function randomBetween(shortest, longest) {
  return shortest + Math.random() * (longest - shortest);
}

function pickPage(account, collectionGuids) {
  const pages = [
    () => get(account, "browse", "/collections"),
    () => get(account, "browse", "/overview"),
    () => get(account, "browse", "/storage-locations/page?limit=25&page=1&sort=recent"),
    () => get(account, "browse", "/devices/sorter-links"),
  ];
  if (collectionGuids.length > 0) {
    const guid = collectionGuids[Math.floor(Math.random() * collectionGuids.length)];
    const cardsPage = Math.ceil(Math.random() * 3);
    const openCollection = () =>
      Promise.all([
        get(account, "browse", `/collections/${guid}/cards?page=${cardsPage}&limit=50&rawCardData=none&alternatives=count`),
        get(account, "browse", `/collections/${guid}/cards/summary`),
      ]);
    pages.push(openCollection, openCollection, openCollection);
  }
  return pages[Math.floor(Math.random() * pages.length)];
}

async function runUser(account, joinDelayMs) {
  try {
    await sleep(joinDelayMs, undefined, { signal: stop.signal });
    usersOnline++;
    let collectionGuids = await openApp(account);
    void holdStream(account);
    while (!stop.signal.aborted) {
      const [shortest, longest] = options.thinkSeconds;
      await sleep(randomBetween(shortest, longest) * 1000, undefined, { signal: stop.signal });
      if (Math.random() < RELOAD_CHANCE) collectionGuids = await openApp(account);
      else await pickPage(account, collectionGuids)();
    }
  } catch (error) {
    if (!stop.signal.aborted) throw error;
  }
}

async function requireDevelopmentInstance() {
  const response = await fetch(`${options.apiBase}/public/version`, { redirect: "error" }).catch((error) =>
    fail(`Couldn't reach ${options.apiBase}: ${error.cause?.code ?? error.message}`),
  );
  const version = (await response.json().catch(() => null))?.data?.version;
  if (typeof version !== "string") fail(`${options.apiBase} doesn't look like a Mault instance (HTTP ${response.status}).`);
  if (!options.isLocal && !version.includes("-dev.")) {
    fail(`${options.apiBase} runs version ${version}, which isn't a development build. This test never runs against production.`);
  }
  return version;
}

async function findUsableAccounts() {
  const accounts = [];
  for (const [index, token] of tokens.entries()) {
    let usableCount = 0;
    for (const orgId of orgIds) {
      const response = await fetch(`${options.apiBase}/feature-flags`, {
        headers: authHeaders({ token, orgId }),
        redirect: "error",
      });
      await response.body?.cancel();
      if (response.status === 401) fail(`Token ${index + 1} was refused. It may have expired: copy a new one.`);
      if (response.ok) {
        accounts.push({ token, orgId });
        usableCount++;
      }
    }
    if (usableCount === 0) fail(`Token ${index + 1} can't open any of the organizations in LOAD_TEST_ORG_IDS.`);
  }
  return accounts;
}

function reasonToStop(stepSamples) {
  if (stepSamples.length < STOP_MIN_REQUESTS) return null;
  const { errorShare, p95 } = summarize(stepSamples);
  if (errorShare > options.maxErrorShare) return `${(errorShare * 100).toFixed(1)}% of requests failed`;
  if (p95 > options.maxP95Ms) return `95% of requests took up to ${Math.round(p95)} ms`;
  return null;
}

function reportStep(targetUsers, stepSamples, clientDelayMs) {
  const row = (label, group) => {
    const { count, errorShare, median, p95, slowest } = summarize(group);
    return `  ${label.padEnd(10)} ${String(count).padStart(6)} requests | median ${Math.round(median)} ms | p95 ${Math.round(p95)} ms | slowest ${Math.round(slowest)} ms | failed ${(errorShare * 100).toFixed(1)}%`;
  };
  console.log(`\n${usersOnline} of ${targetUsers} users online | live streams open ${streams.open}, refused ${streams.refused}, dropped ${streams.dropped}`);
  for (const page of ["app start", "browse"]) {
    const group = stepSamples.filter((sample) => sample.page === page);
    if (group.length > 0) console.log(row(page, group));
  }
  const byPath = Map.groupBy(stepSamples, (sample) => sample.path);
  const slowestPaths = [...byPath]
    .map(([path, group]) => ({ path, p95: summarize(group).p95 }))
    .sort((a, b) => b.p95 - a.p95)
    .slice(0, 3);
  if (slowestPaths.length > 0) {
    console.log(`  slowest    ${slowestPaths.map(({ path, p95 }) => `${path} ${Math.round(p95)} ms`).join(", ")}`);
  }
  const failures = Map.groupBy(stepSamples.filter((sample) => sample.error), (sample) => `${sample.path} ${sample.error}`);
  for (const [failure, group] of [...failures].sort((a, b) => b[1].length - a[1].length).slice(0, 5)) {
    console.log(`  failed     ${group.length}x ${failure}`);
  }
  if (clientDelayMs > BUSY_CLIENT_DELAY_MS) {
    console.log(`  This computer was too busy (${Math.round(clientDelayMs)} ms delays), so these times are too high. Use fewer users or a second computer.`);
  }
}

const version = await requireDevelopmentInstance();
const accounts = await findUsableAccounts();
const totalMs = options.steps.length * options.stepMs;
const tokensUsableForMs = Math.min(...tokens.map(tokenExpiresAt)) - Date.now() - TOKEN_EXPIRY_MARGIN_MS;
if (tokensUsableForMs < totalMs) {
  fail(`A token expires too soon: the test takes ${Math.ceil(totalMs / 60_000)} min, the token lasts ${Math.max(Math.floor(tokensUsableForMs / 60_000), 0)} min. Copy a new token or use shorter steps.`);
}
const highestUsers = options.steps.at(-1);
console.log(`Testing ${options.apiBase} (version ${version}) for about ${Math.ceil(totalMs / 60_000)} min.`);
console.log(`${tokens.length} account(s), ${orgIds.length} organization(s), up to ${highestUsers} users. Only GET requests are sent.`);
if (highestUsers > tokens.length * STREAMS_PER_ACCOUNT_MAX) {
  console.log(`Live streams stop at ${tokens.length * STREAMS_PER_ACCOUNT_MAX}: each account may hold ${STREAMS_PER_ACCOUNT_MAX}.`);
}

const users = [];
let lastGoodUsers = 0;
for (const targetUsers of options.steps) {
  samples = [];
  const clientDelay = monitorEventLoopDelay({ resolution: 20 });
  clientDelay.enable();
  const joinWindowMs = options.stepMs * JOIN_WINDOW_SHARE;
  while (users.length < targetUsers) {
    users.push(runUser(accounts[users.length % accounts.length], Math.random() * joinWindowMs));
  }
  const stepEndsAt = Date.now() + options.stepMs;
  while (!stop.signal.aborted && Date.now() < stepEndsAt) {
    await sleep(Math.min(STOP_CHECK_INTERVAL_MS, Math.max(stepEndsAt - Date.now(), 1)), undefined, { signal: stop.signal }).catch(() => undefined);
    const reason = reasonToStop(samples);
    if (reason && !stop.signal.aborted) stop.abort(reason);
  }
  clientDelay.disable();
  reportStep(targetUsers, samples, clientDelay.percentile(99) / 1e6);
  if (stop.signal.aborted) break;
  lastGoodUsers = targetUsers;
}

const stopReason = stop.signal.aborted ? stop.signal.reason : null;
stop.abort("finished");
await Promise.allSettled(users);
console.log(
  stopReason
    ? `\nStopped early: ${stopReason}. Last step that finished within the limits: ${lastGoodUsers} users.`
    : `\nFinished every step within the limits, up to ${lastGoodUsers} users.`,
);
process.exit(0);
