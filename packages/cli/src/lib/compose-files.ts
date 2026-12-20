import {
  CADDY_IMAGE,
  COMPOSE_FILE_NAME,
  COMPOSE_SOURCE_BASE_URL,
  COMPOSE_SOURCE_BRANCH_FOR_MOVING_TAGS,
  COMPOSE_SOURCE_FILE,
  DISCORD_BOT_SERVICE,
  DOWNLOAD_TIMEOUT_MS,
  MOVING_IMAGE_TAGS,
  OVERRIDE_FILE_HEADER,
  SERVER_SCRIPTS_DIRECTORY,
  SERVICES_NEVER_STARTED,
  SWITCHED_OFF_SERVICE_PROFILE,
} from "./constants/install";
import type { InstallConfig } from "./interfaces/install";

export function composeSourceUrl(imageTag: string): string {
  const ref = MOVING_IMAGE_TAGS.includes(imageTag)
    ? COMPOSE_SOURCE_BRANCH_FOR_MOVING_TAGS
    : imageTag;
  return `${COMPOSE_SOURCE_BASE_URL}/${encodeURIComponent(ref)}/${COMPOSE_SOURCE_FILE}`;
}

export async function downloadComposeFile(imageTag: string): Promise<string> {
  const url = composeSourceUrl(imageTag);
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`Downloading ${url} failed with HTTP ${response.status}.`);
  }
  return response.text();
}

function webPortsYaml(config: InstallConfig): string[] {
  if (config.access === "domain") return [];
  const binding =
    config.access === "proxy"
      ? `127.0.0.1:${config.httpPort}:80`
      : `${config.httpPort}:80`;
  return ["  web:", "    ports:", `      - "${binding}"`];
}

function caddyYaml(config: InstallConfig): string[] {
  if (config.access !== "domain" || !config.domain) return [];
  return [
    "  caddy:",
    `    image: ${CADDY_IMAGE}`,
    `    command: ["caddy", "reverse-proxy", "--from", ${JSON.stringify(config.domain)}, "--to", "web:80"]`,
    "    ports:",
    '      - "80:80"',
    '      - "443:443"',
    '      - "443:443/udp"',
    "    volumes:",
    "      - caddy-data:/data",
    "      - caddy-config:/config",
    "    depends_on:",
    "      - web",
    "    restart: unless-stopped",
  ];
}

function dailyJobsYaml(config: InstallConfig): string[] {
  if (!config.dailyJobs) return [];
  return [
    "  jobs:",
    "    extends:",
    `      file: ${COMPOSE_FILE_NAME}`,
    "      service: server",
    `    command: ["node", "${SERVER_SCRIPTS_DIRECTORY}/run-daily-jobs.js"]`,
    "    environment:",
    `      MAULT_DAILY_JOBS_HOUR: "${config.dailyJobsHour}"`,
    `      TZ: ${JSON.stringify(config.timeZone)}`,
    "    healthcheck:",
    "      disable: true",
    "    depends_on:",
    "      server:",
    "        condition: service_healthy",
    "    restart: unless-stopped",
  ];
}

export function switchedOffServices(config: InstallConfig): string[] {
  return config.discordBot
    ? [...SERVICES_NEVER_STARTED]
    : [DISCORD_BOT_SERVICE, ...SERVICES_NEVER_STARTED];
}

function switchedOffServicesYaml(config: InstallConfig): string[] {
  return switchedOffServices(config).flatMap((service) => [
    `  ${service}:`,
    `    profiles: ["${SWITCHED_OFF_SERVICE_PROFILE}"]`,
  ]);
}

export function buildComposeOverride(config: InstallConfig): string {
  const services = [
    ...webPortsYaml(config),
    ...caddyYaml(config),
    ...dailyJobsYaml(config),
    ...switchedOffServicesYaml(config),
  ];
  const volumes =
    config.access === "domain" && config.domain
      ? ["volumes:", "  caddy-data:", "  caddy-config:"]
      : [];
  return `${[OVERRIDE_FILE_HEADER, "services:", ...services, ...volumes].join("\n")}\n`;
}
