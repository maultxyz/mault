export const INSTALL_CONFIG_FILE_NAME = "mault.json";

export const ENV_FILE_NAME = ".env";

export const COMPOSE_FILE_NAME = "docker-compose.yml";

export const COMPOSE_OVERRIDE_FILE_NAME = "docker-compose.override.yml";

export const INSTALL_FILE_NAMES = [
  ENV_FILE_NAME,
  INSTALL_CONFIG_FILE_NAME,
  COMPOSE_FILE_NAME,
  COMPOSE_OVERRIDE_FILE_NAME,
];

export const UNINSTALL_CONFIRMATION_WORD = "delete";

export const DEFAULT_INSTALL_DIRECTORY = "mault";

export const DEFAULT_IMAGE_TAG = "latest";

export const DEFAULT_HTTP_PORT = 8080;

export const DEFAULT_DAILY_JOBS_HOUR = 4;

export const DEFAULT_CATALOG_LANGUAGES = ["en"];

export const COMPOSE_SOURCE_FILE = "docker-compose-coolify.yml";

export const COMPOSE_SOURCE_BASE_URL = "https://raw.githubusercontent.com/maultxyz/mault";

export const COMPOSE_SOURCE_BRANCH_FOR_MOVING_TAGS = "master";

export const MOVING_IMAGE_TAGS = ["latest", "dev"];

export const COMPOSE_WAIT_TIMEOUT_SECONDS = 600;

export const DOWNLOAD_TIMEOUT_MS = 30_000;

export const CADDY_IMAGE = "caddy:2";

export const SERVER_SCRIPTS_DIRECTORY = "packages/server/dist/scripts";

export const DISCORD_BOT_SERVICE = "bot";

export const SERVICES_NEVER_STARTED = ["shortener"];

export const SWITCHED_OFF_SERVICE_PROFILE = "switched-off";

export const DATABASE_VOLUME = "mault-postgres";

export const SECRET_ENV_KEYS = [
  "POSTGRES_PASSWORD",
  "IMPERSONATION_SECRET",
  "OWN_AUTH_TOKEN_PEPPER",
  "MONITOR_LINK_SECRET",
  "BOT_API_SECRET",
  "CARD_API_USER_AGENT",
] as const;

export const SECRET_BYTES = 32;

export const USER_AGENT_SUFFIX_BYTES = 4;

export const NEON_SETUP_STEPS = [
  "Create a project at https://console.neon.tech and run: CREATE EXTENSION IF NOT EXISTS vector;",
  "Turn on Neon Auth (Dashboard > Auth) before the first start: the database rules use it.",
  "Copy the pooled connection string, the Neon Auth URL and the Data API URL.",
];

export const RESEND_SETUP_STEPS = [
  "Sign up at https://resend.com (the free plan sends 3,000 emails a month).",
  "Add and verify your domain under Domains, so emails can come from it.",
  "Create an API key under API Keys with Sending access.",
];

export const ENV_FILE_HEADER = [
  "# Written by `mault setup`. Secrets are kept when you rerun it.",
  "# Other settings you add here are kept too; see .env.docker.example in the Mault repo.",
];

export const OVERRIDE_FILE_HEADER =
  "# Written by `mault setup` and `mault update`. Rerun `mault setup` to change it; edits here are replaced.";
