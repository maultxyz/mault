import {
  cancel,
  confirm,
  intro,
  log,
  multiselect,
  note,
  outro,
  password,
  select,
  spinner,
  text,
} from "@clack/prompts";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { fetchCatalogManifest } from "../lib/catalog-choices";
import { FEATURE_FLAG_KEYS } from "../../../shared/src/constants/feature-flags.constant";
import { DATA_SECTION_CHOICES } from "../lib/constants/data-sections";
import {
  applyFeatureFlags,
  featureFlagChoices,
  featureFlagsSummary,
  readRunningFeatureFlags,
} from "../lib/feature-flags";
import {
  applyDataSections,
  dataSectionsSummary,
  readRunningDataSections,
} from "../lib/data-sections";
import {
  DEFAULT_DAILY_JOBS_HOUR,
  DEFAULT_HTTP_PORT,
  DEFAULT_IMAGE_TAG,
  DEFAULT_INSTALL_DIRECTORY,
  NEON_SETUP_STEPS,
  RESEND_SETUP_STEPS,
} from "../lib/constants/install";
import {
  dockerComposeVersion,
  dockerIsRunning,
  leftoverDatabaseVolume,
  removeVolumeWithContainers,
  runServerScript,
  startStack,
} from "../lib/docker";
import type {
  AccessChoice,
  CatalogChoice,
  CommandOptions,
  DatabaseChoice,
  DiscordSettings,
  EmailSettings,
  FeatureFlagMode,
  InstallConfig,
  NeonSettings,
} from "../lib/interfaces/install";
import {
  isInstallDirectory,
  readEnvValues,
  readInstallConfig,
  writeInstall,
} from "../lib/install-state";
import {
  answered,
  domainName,
  formatHour,
  httpUrl,
  portNumber,
  postgresUrl,
  requiredText,
  senderAddress,
  trimmedUrl,
} from "../lib/prompt";
import { chooseCatalogs, importCatalogs } from "./catalogs";

function lanAddress(): string {
  for (const addresses of Object.values(networkInterfaces())) {
    const address = addresses?.find((entry) => entry.family === "IPv4" && !entry.internal);
    if (address) return address.address;
  }
  return "localhost";
}

async function checkDocker(): Promise<void> {
  const version = await dockerComposeVersion();
  if (!version) {
    cancel(
      "Mault runs in Docker. Install Docker Desktop (Windows, macOS) or Docker Engine with the Compose plugin (Linux), then run this again.",
    );
    process.exit(1);
  }
  if (!(await dockerIsRunning())) {
    cancel("Docker is installed but not running. Start it, then run this again.");
    process.exit(1);
  }
  log.success(`Docker Compose ${version} found.`);
}

async function askNeon(existing: ReadonlyMap<string, string>): Promise<NeonSettings> {
  note(NEON_SETUP_STEPS.map((step, index) => `${index + 1}. ${step}`).join("\n"), "Set up Neon first");
  const databaseUrl = answered(
    await text({
      message: "Pooled connection string (postgresql://...)",
      initialValue: existing.get("DATABASE_URL"),
      validate: postgresUrl,
    }),
  );
  const authUrl = answered(
    await text({
      message: "Neon Auth URL",
      initialValue: existing.get("NEON_AUTH_URL"),
      validate: httpUrl,
    }),
  );
  const dataApiUrl = answered(
    await text({
      message: "Neon Data API URL",
      initialValue: existing.get("VITE_NEON_DATA_API_URL"),
      validate: httpUrl,
    }),
  );
  return {
    databaseUrl: databaseUrl.trim(),
    authUrl: trimmedUrl(authUrl),
    dataApiUrl: trimmedUrl(dataApiUrl),
  };
}

async function askPort(initial: number): Promise<number> {
  return Number(
    answered(
      await text({
        message: "Port for the web app",
        initialValue: String(initial),
        validate: portNumber,
      }),
    ),
  );
}

async function askAccess(
  existing: InstallConfig | null,
): Promise<Pick<InstallConfig, "access" | "publicUrl" | "httpPort" | "domain">> {
  const access = answered(
    await select<AccessChoice>({
      message: "How will people open Mault?",
      initialValue: existing?.access ?? "network",
      options: [
        { value: "network", label: "On this computer or my home network", hint: "plain http, no domain needed" },
        { value: "domain", label: "On my own domain, with HTTPS set up for me", hint: "ports 80 and 443 must reach this machine" },
        { value: "proxy", label: "Behind a reverse proxy I already run", hint: "Mault listens on 127.0.0.1 only" },
      ],
    }),
  );
  const httpPort = existing?.httpPort ?? DEFAULT_HTTP_PORT;
  if (access === "domain") {
    const domain = answered(
      await text({
        message: "Domain name (its DNS A or AAAA record must point at this machine)",
        initialValue: existing?.domain ?? undefined,
        placeholder: "mault.example.com",
        validate: domainName,
      }),
    ).trim().toLowerCase();
    return { access, domain, httpPort, publicUrl: `https://${domain}` };
  }
  const port = await askPort(httpPort);
  const suggestedUrl =
    access === "network" ? `http://${lanAddress()}:${port}` : existing?.publicUrl;
  const publicUrl = answered(
    await text({
      message:
        access === "network"
          ? "Address people will type to open Mault"
          : "Public address your proxy serves Mault at",
      initialValue: existing?.access === access ? existing.publicUrl : suggestedUrl,
      placeholder: "https://mault.example.com",
      validate: httpUrl,
    }),
  );
  return { access, domain: null, httpPort: port, publicUrl: trimmedUrl(publicUrl) };
}

async function askDiscord(existing: ReadonlyMap<string, string>): Promise<DiscordSettings | null> {
  const wantsDiscord = answered(
    await confirm({
      message: "Connect a Discord bot for scan notifications? (you can add it later)",
      initialValue: existing.has("DISCORD_BOT_TOKEN"),
    }),
  );
  if (!wantsDiscord) return null;
  const existingToken = existing.get("DISCORD_BOT_TOKEN");
  const enteredToken = answered(
    await password({
      message: existingToken ? "Discord bot token (leave empty to keep the saved one)" : "Discord bot token",
      validate: existingToken ? undefined : requiredText,
    }),
  );
  const botToken = enteredToken?.trim() || existingToken || "";
  const clientId = answered(
    await text({
      message: "Discord application (client) ID",
      initialValue: existing.get("DISCORD_CLIENT_ID"),
      validate: requiredText,
    }),
  );
  return { botToken: botToken.trim(), clientId: clientId.trim() };
}

async function clearLeftoverDatabase(directory: string): Promise<boolean> {
  const volume = await leftoverDatabaseVolume(directory);
  if (!volume) return true;
  log.warn(
    `An earlier Mault database from a folder named "${path.basename(path.resolve(directory))}" is still in Docker (${volume}), but its password is gone with that folder's settings, so Mault can't open it.`,
  );
  const deletesDatabase = answered(
    await confirm({
      message: "Delete that old database, with its accounts and cards, and start fresh?",
      initialValue: false,
    }),
  );
  if (!deletesDatabase) {
    log.info("To keep it, put the old folder's .env back and run setup again, or choose a folder with another name.");
    return false;
  }
  await removeVolumeWithContainers(volume);
  log.success("Old database deleted.");
  return true;
}

async function askEmail(existing: ReadonlyMap<string, string>): Promise<EmailSettings | null> {
  const wantsEmail = answered(
    await confirm({
      message:
        "Send password reset and invite emails through Resend? (otherwise invites are shared as links and passwords can't be reset by email)",
      initialValue: existing.has("RESEND_API_KEY"),
    }),
  );
  if (!wantsEmail) return null;
  note(RESEND_SETUP_STEPS.map((step, index) => `${index + 1}. ${step}`).join("\n"), "Set up Resend");
  const existingKey = existing.get("RESEND_API_KEY");
  const enteredKey = answered(
    await password({
      message: existingKey ? "Resend API key (leave empty to keep the saved one)" : "Resend API key (re_...)",
      validate: existingKey ? undefined : requiredText,
    }),
  );
  const fromAddress = answered(
    await text({
      message: "Send emails from (an address on your verified domain)",
      initialValue: existing.get("RESEND_FROM_EMAIL"),
      placeholder: "Mault <mault@example.com>",
      validate: senderAddress,
    }),
  );
  return {
    resendApiKey: enteredKey?.trim() || existingKey || "",
    fromAddress: fromAddress.trim(),
  };
}

async function askDailyJobs(
  existing: InstallConfig | null,
  timeZone: string,
): Promise<Pick<InstallConfig, "dailyJobs" | "dailyJobsHour">> {
  const initialHour = existing?.dailyJobsHour ?? DEFAULT_DAILY_JOBS_HOUR;
  const dailyJobs = answered(
    await confirm({
      message: "Update card data and prices once a day?",
      initialValue: existing?.dailyJobs ?? true,
    }),
  );
  if (!dailyJobs) return { dailyJobs, dailyJobsHour: initialHour };
  const dailyJobsHour = answered(
    await select<number>({
      message: `What time should it run? (${timeZone})`,
      initialValue: initialHour,
      maxItems: 8,
      options: Array.from({ length: 24 }, (_, hour) => ({
        value: hour,
        label: formatHour(hour),
        hint: hour === DEFAULT_DAILY_JOBS_HOUR ? "default, a quiet time for most people" : undefined,
      })),
    }),
  );
  return { dailyJobs, dailyJobsHour };
}

async function askCatalogs(): Promise<CatalogChoice | null> {
  const loading = spinner();
  loading.start("Loading the list of card catalogs");
  try {
    const manifest = await fetchCatalogManifest();
    loading.stop("Card catalogs loaded.");
    return await chooseCatalogs(manifest);
  } catch (error) {
    loading.stop("Couldn't load the card catalogs.");
    log.warn(
      `${error instanceof Error ? error.message : String(error)} Run \`mault catalogs\` once Mault is running.`,
    );
    return null;
  }
}

function summary(
  directory: string,
  config: InstallConfig,
  catalogs: CatalogChoice | null,
  discord: DiscordSettings | null,
  email: EmailSettings | null,
): string {
  return [
    `Folder:       ${directory}`,
    `Database:     ${config.database === "local" ? "Postgres on this machine" : "Neon"}`,
    `Address:      ${config.publicUrl}${config.access === "domain" ? " (HTTPS by Caddy)" : ""}`,
    `Website:      ${config.marketingPages ? "public pages and the app" : "the app only (opens on sign-in)"}`,
    `Sign-up:      ${config.database === "neon" ? "Neon Auth" : config.inviteOnlySignUp ? "first account, then invitations only" : "open"}`,
    `Email:        ${config.database === "neon" ? "sent by Neon Auth" : email ? `Resend, from ${email.fromAddress}` : "off (invites as links)"}`,
    `Card games:   ${catalogs ? `${catalogs.gameKeys.join(", ")} (${catalogs.languages.join(", ")})` : "none yet"}`,
    `Daily sync:   ${config.dailyJobs ? `card data and prices at ${formatHour(config.dailyJobsHour)} (${config.timeZone})` : "off"}`,
    `Data kept:    ${dataSectionsSummary(config.disabledDataSections ?? [])}`,
    `Features:     ${featureFlagsSummary(config.disabledFeatureFlags ?? [], featureFlagChoices(FEATURE_FLAG_KEYS).length)}`,
    `Discord bot:  ${discord ? "on" : "off"}`,
    `Images:       ${config.imageTag}`,
  ].join("\n");
}

async function askDataSections(
  directory: string,
  existing: InstallConfig | null,
  database: DatabaseChoice,
): Promise<string[]> {
  const current = existing
    ? ((await readRunningDataSections(directory)) ?? existing.disabledDataSections ?? [])
    : [];
  if (database === "neon") {
    log.info("Neon's free tier has 0.5 GB of storage. Turning off scan photos saves the most space.");
  }
  const allKeys = DATA_SECTION_CHOICES.map(({ key }) => key);
  const kept = answered(
    await multiselect<string>({
      message: "Which data should Mault keep? (space to toggle, enter to confirm)",
      options: DATA_SECTION_CHOICES.map(({ key, label, hint }) => ({ value: key, label, hint })),
      initialValues: allKeys.filter((key) => !current.includes(key)),
      required: false,
    }),
  );
  const disabled = allKeys.filter((key) => !kept.includes(key));
  if (existing && disabled.some((key) => !current.includes(key))) {
    log.info(
      "Data already saved stays. Delete it in Admin > App settings > Data and storage if you need the space.",
    );
  }
  return disabled;
}

async function askFeatureFlags(
  directory: string,
  existing: InstallConfig | null,
): Promise<string[]> {
  const choices = featureFlagChoices(FEATURE_FLAG_KEYS);
  const allKeys = choices.map(({ key }) => key);
  const answeredBefore = existing?.disabledFeatureFlags !== undefined;
  const current = answeredBefore
    ? ((await readRunningFeatureFlags(directory, allKeys)) ?? existing?.disabledFeatureFlags ?? [])
    : [];
  const mode = answered(
    await select<FeatureFlagMode>({
      message: "Which features should be on? New features start behind a switch (feature flag).",
      initialValue: current.length === 0 ? "all" : "choose",
      options: [
        { value: "all", label: "All of them", hint: "recommended; new ones turn on as you update" },
        { value: "choose", label: "Let me choose", hint: "switch each feature on or off" },
      ],
    }),
  );
  if (mode === "all") return [];
  const on = answered(
    await multiselect<string>({
      message: "Switch features on or off (space to toggle, a for all, enter to confirm)",
      options: choices.map(({ key, label, hint }) => ({ value: key, label, hint })),
      initialValues: allKeys.filter((key) => !current.includes(key)),
      required: false,
    }),
  );
  log.info("You can change these later in Admin > Feature flags, or by running setup again.");
  return allKeys.filter((key) => !on.includes(key));
}

async function saveFeatureFlagChoices(directory: string, disabledKeys: readonly string[]): Promise<void> {
  try {
    if (await applyFeatureFlags(directory, disabledKeys, false)) {
      log.success(
        `Features: ${featureFlagsSummary(disabledKeys, featureFlagChoices(FEATURE_FLAG_KEYS).length)}.`,
      );
    }
  } catch (error) {
    log.warn(
      `Couldn't switch features: ${error instanceof Error ? error.message : String(error)} Change them in Admin > Feature flags.`,
    );
  }
}

async function saveDataSections(directory: string, disabledKeys: readonly string[]): Promise<void> {
  try {
    if (await applyDataSections(directory, disabledKeys)) {
      log.success(`Mault now keeps ${dataSectionsSummary(disabledKeys)}.`);
    }
  } catch (error) {
    log.warn(
      `Couldn't save which data to keep: ${error instanceof Error ? error.message : String(error)} Change it in Admin > App settings > Data and storage.`,
    );
  }
}

async function installCatalogsAndPrices(directory: string, catalogs: CatalogChoice): Promise<boolean> {
  try {
    log.step("Installing card catalogs (this can take a few minutes for big games)");
    await importCatalogs(directory, catalogs);
  } catch (error) {
    log.error(
      `No card games were installed. ${error instanceof Error ? error.message : String(error)} Mault is running; install them with \`mault catalogs\`.`,
    );
    return false;
  }
  try {
    log.step("Pulling prices for the first time");
    await runServerScript(directory, "sync-prices", [`--games=${catalogs.gameKeys.join(",")}`]);
  } catch (error) {
    log.warn(
      `Couldn't pull prices yet. ${error instanceof Error ? error.message : String(error)} The daily sync tries again.`,
    );
  }
  return true;
}

function finalNote(directory: string, config: InstallConfig): string {
  const lines = [
    `Open ${config.publicUrl} and create your account.`,
    config.database === "local"
      ? "The first account becomes the platform admin."
      : "Make your account platform admin in Neon's SQL editor:\n  UPDATE neon_auth.user SET role = 'admin' WHERE email = 'you@example.com';",
  ];
  if (config.access === "domain") {
    lines.push("HTTPS certificates are requested on the first visit; give it a minute.");
  }
  lines.push(
    "",
    `Commands (run them in ${directory}):`,
    "  npx @maultxyz/mault status      what is running",
    "  npx @maultxyz/mault logs        follow the logs",
    "  npx @maultxyz/mault catalogs    add card games or languages",
    "  npx @maultxyz/mault update      install the newest Mault",
  );
  if (config.database === "local") {
    lines.push("  npx @maultxyz/mault backup      save a database backup");
  }
  return lines.join("\n");
}

export async function setupCommand(options: CommandOptions): Promise<void> {
  intro("Mault self-hosting setup");
  await checkDocker();

  const directory = path.resolve(
    options.directory ??
      answered(
        await text({
          message: "Folder for Mault's settings",
          initialValue: DEFAULT_INSTALL_DIRECTORY,
          validate: requiredText,
        }),
      ),
  );
  const existingConfig = isInstallDirectory(directory) ? await readInstallConfig(directory) : null;
  const existingEnv = await readEnvValues(directory);
  if (existingConfig) {
    log.info("Mault is already set up in this folder. Your answers replace its settings; secrets, accounts and cards stay.");
  }

  const database = answered(
    await select<DatabaseChoice>({
      message: "Where should accounts and cards be kept?",
      initialValue: existingConfig?.database ?? "local",
      options: [
        { value: "local", label: "On this machine", hint: "Postgres in Docker; backups are up to you" },
        { value: "neon", label: "Neon", hint: "hosted Postgres with point-in-time restore and email sign-in; the free tier is enough" },
      ],
    }),
  );
  if (existingConfig && existingConfig.database !== database) {
    log.warn("Switching where data is kept doesn't move what is already stored.");
  }
  if (database === "local" && !existingEnv.get("POSTGRES_PASSWORD")) {
    const keepsGoing = await clearLeftoverDatabase(directory);
    if (!keepsGoing) {
      cancel("Nothing was changed.");
      return;
    }
  }
  const neon = database === "neon" ? await askNeon(existingEnv) : null;
  const accessSettings = await askAccess(existingConfig);
  const inviteOnlySignUp =
    database === "local" &&
    answered(
      await confirm({
        message: "After your account, only let invited people sign up?",
        initialValue: existingConfig?.inviteOnlySignUp ?? accessSettings.access !== "network",
      }),
    );
  const email = database === "local" ? await askEmail(existingEnv) : null;
  const marketingPages = answered(
    await confirm({
      message:
        "Also show Mault's public website (home page, features, build and setup guides)? If not, visitors go straight to sign-in.",
      initialValue: existingConfig?.marketingPages ?? false,
    }),
  );
  const catalogs = await askCatalogs();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const { dailyJobs, dailyJobsHour } = await askDailyJobs(existingConfig, timeZone);
  const disabledDataSections = await askDataSections(directory, existingConfig, database);
  const disabledFeatureFlags = await askFeatureFlags(directory, existingConfig);
  const discord = await askDiscord(existingEnv);

  const config: InstallConfig = {
    imageTag: options.imageTag ?? existingConfig?.imageTag ?? DEFAULT_IMAGE_TAG,
    database,
    ...accessSettings,
    inviteOnlySignUp,
    dailyJobs,
    dailyJobsHour,
    timeZone,
    disabledDataSections,
    disabledFeatureFlags,
    marketingPages,
    discordBot: discord !== null,
  };
  note(summary(directory, config, catalogs, discord, email), "Ready to start");
  const confirmed = answered(
    await confirm({ message: "Write these settings and start Mault?", initialValue: true }),
  );
  if (!confirmed) {
    cancel("Nothing was changed.");
    return;
  }

  await writeInstall(directory, { config, neon, discord, email });
  log.success(`Settings written to ${directory}.`);
  log.step("Downloading and starting Mault (the first start takes a few minutes)");
  await startStack(directory, config);
  log.success("Mault is running.");
  await saveFeatureFlagChoices(directory, disabledFeatureFlags);
  await saveDataSections(directory, disabledDataSections);
  const catalogsInstalled = catalogs ? await installCatalogsAndPrices(directory, catalogs) : true;

  note(finalNote(directory, config), "Next steps");
  outro(catalogsInstalled ? "Done." : "Mault is running, but without card games: see the error above.");
}
