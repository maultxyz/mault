import { REPO_URL } from "@/lib/constants/links";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import type {
  SelfHostAuth,
  SelfHostBoard,
  SelfHostCommandGroup,
  SelfHostHost,
  SelfHostOption,
  SelfHostSection,
  SelfHostSetupState,
  SelfHostSorter,
} from "@/lib/interfaces/self-host";
import {
  IconBrandDocker,
  IconLink,
  IconCloud,
  IconCloudUpload,
  IconCpu,
  IconDatabase,
  IconPlug,
} from "@tabler/icons-react";

export const SELF_HOST_PATH = MARKETING_PAGE_PATHS.selfHost;

export const SELF_HOST_COMPLETION_ANCHOR = "self-host-complete";

export const SELF_HOST_SETUP_ANCHOR = "setup";

export const SELF_HOST_COMMANDS_ANCHOR = "commands";

export const SELF_HOST_SETUP_PARAMS = {
  host: "host",
  auth: "auth",
  sorter: "sorter",
  board: "board",
} as const;

export const SELF_HOST_RECOMMENDED_HOST: SelfHostHost = "linked";

export const SELF_HOST_BOARD_HOSTS: readonly SelfHostHost[] = ["linked", "pi"];

export const DEFAULT_SELF_HOST_SETUP: SelfHostSetupState = {
  host: SELF_HOST_RECOMMENDED_HOST,
  auth: "local",
  sorter: "usb",
  board: "raspberry-pi",
};

export const SELF_HOST_HOST_OPTIONS: SelfHostOption<SelfHostHost>[] = [
  { value: "linked", icon: IconLink },
  { value: "compose", icon: IconBrandDocker },
  { value: "coolify", icon: IconCloudUpload },
  { value: "pi", icon: IconCpu },
];

export const SELF_HOST_SORTER_OPTIONS: SelfHostOption<SelfHostSorter>[] = [
  { value: "gpio", icon: IconCpu },
  { value: "usb", icon: IconPlug },
];

export const SELF_HOST_BOARD_OPTIONS: SelfHostOption<SelfHostBoard>[] = [
  { value: "raspberry-pi", icon: IconCpu },
  { value: "orange-pi-zero4", icon: IconCpu },
];

export const SELF_HOST_RECOMMENDED_AUTH: SelfHostAuth = "neon";

export const SELF_HOST_AUTH_OPTIONS: SelfHostOption<SelfHostAuth>[] = [
  { value: "neon", icon: IconCloud },
  { value: "local", icon: IconDatabase },
];

const SELF_HOST_CLI = "npx @maultxyz/mault";

const IMPORT_CARD_CATALOGS = "node packages/server/dist/scripts/import-card-catalogs.js";

export const SELF_HOST_PI_RELEASE_URL = `${REPO_URL}/releases/tag/pi-latest`;

export const SELF_HOST_PI_INSTALL_COMMAND = `curl -fsSL ${REPO_URL}/releases/download/pi-latest/install.sh | sudo MAULT_HOSTING=self bash`;

export const SELF_HOST_LINKED_PI_INSTALL_COMMAND = `curl -fsSL ${REPO_URL}/releases/download/pi-latest/install.sh | sudo MAULT_HOSTING=hosted bash`;

export const SELF_HOST_LINKED_PI_BOOT_CONFIG =
  "hosting=mault.xyz\nusername=\npassword=\nssh=yes\nwifi_name=\nwifi_password=\nwifi_country=US";

export const SELF_HOST_PI_BOOT_CONFIG =
  "hosting=self\nusername=\npassword=\nssh=yes\nwifi_name=\nwifi_password=\nwifi_country=US";

const NEON_MIGRATE = "pnpm --filter @magic-vault/server db:migrate";

export const SELF_HOST_SECTIONS: SelfHostSection[] = [
  {
    key: "requirements",
    kind: "prerequisites",
    steps: [
      {
        key: "docker",
        code: "docker compose version",
        hasExpectedResult: true,
        hasTroubleshooting: true,
        when: { host: "compose" },
      },
      { key: "nodeNpx", when: { host: "compose" } },
      { key: "coolify", when: { host: "coolify" } },
      { key: "neonAccount", when: { auth: "neon" } },
      {
        key: "node",
        code: "corepack enable",
        when: { auth: "neon", host: "coolify" },
      },
      { key: "piBoard", when: { host: SELF_HOST_BOARD_HOSTS } },
      { key: "piCard", when: { host: SELF_HOST_BOARD_HOSTS } },
      { key: "piWebcam", when: { host: SELF_HOST_BOARD_HOSTS } },
      {
        key: "piSorterGpio",
        when: { host: SELF_HOST_BOARD_HOSTS, sorter: "gpio" },
      },
      {
        key: "piSorterUsb",
        when: { host: SELF_HOST_BOARD_HOSTS, sorter: "usb" },
      },
      { key: "piNetwork", when: { host: SELF_HOST_BOARD_HOSTS } },
      { key: "maultAccount", when: { host: "linked" } },
      { key: "piSsh", when: { host: SELF_HOST_BOARD_HOSTS } },
      { key: "huggingface" },
      { key: "domain", when: { host: "compose" } },
    ],
  },
  {
    key: "neon",
    when: { auth: "neon" },
    steps: [
      { key: "project", code: "CREATE EXTENSION IF NOT EXISTS vector;" },
      { key: "auth" },
      { key: "urls" },
      { key: "storage", when: { host: "coolify" } },
      { key: "envCompose", kind: "info", when: { host: "compose" } },
      {
        key: "clone",
        code: `git clone ${REPO_URL}.git\ncd mault\ncp .env.neon.example .env`,
        when: { host: "coolify" },
      },
      {
        key: "migrate",
        code: `pnpm install\n${NEON_MIGRATE}`,
        hasNote: true,
        when: { host: "coolify" },
      },
    ],
  },
  {
    key: "configure",
    when: { host: "compose" },
    steps: [
      {
        key: "wizard",
        code: `${SELF_HOST_CLI} setup`,
        hasNote: true,
        hasExpectedResult: true,
        hasTroubleshooting: true,
      },
      { key: "answers", kind: "info" },
      { key: "files", kind: "info" },
    ],
  },
  {
    key: "coolify",
    when: { host: "coolify" },
    steps: [
      { key: "compose", code: REPO_URL },
      {
        key: "images",
        kind: "info",
        code: "ghcr.io/maultxyz/mault-server\nghcr.io/maultxyz/mault-web\nghcr.io/maultxyz/mault-bot",
      },
      {
        key: "env",
        code: "openssl rand -hex 32",
        hasNote: true,
        when: { auth: "local" },
      },
      {
        key: "envNeon",
        code: "AUTH_PROVIDER=neon\nVITE_AUTH_PROVIDER=neon\nMAULT_HOSTING=self\nDATABASE_SSL=true",
        hasNote: true,
        when: { auth: "neon" },
      },
      { key: "domain" },
      { key: "deploy" },
    ],
  },
  {
    key: "start",
    when: { host: "compose" },
    steps: [
      {
        key: "status",
        code: `${SELF_HOST_CLI} status`,
        hasExpectedResult: true,
        hasTroubleshooting: true,
      },
      { key: "logs", code: `${SELF_HOST_CLI} logs server` },
    ],
  },
  {
    key: "piHardware",
    when: { host: SELF_HOST_BOARD_HOSTS },
    steps: [
      { key: "gpio", kind: "info", when: { sorter: "gpio" } },
      {
        key: "raspberry",
        kind: "info",
        when: { sorter: "gpio", board: "raspberry-pi" },
      },
      {
        key: "orange",
        kind: "info",
        hasNote: true,
        when: { sorter: "gpio", board: "orange-pi-zero4" },
      },
      { key: "usb", kind: "info", when: { sorter: "usb" } },
      { key: "bluetooth", hasNote: true, when: { sorter: "usb" } },
    ],
  },
  {
    key: "linkedInstall",
    when: { host: "linked" },
    steps: [
      {
        key: "flash",
        code: SELF_HOST_PI_RELEASE_URL,
        hasNote: true,
        when: { board: "raspberry-pi" },
      },
      {
        key: "config",
        code: SELF_HOST_LINKED_PI_BOOT_CONFIG,
        hasNote: true,
        when: { board: "raspberry-pi" },
      },
      { key: "boot", hasNote: true, when: { board: "raspberry-pi" } },
      {
        key: "installOther",
        code: SELF_HOST_LINKED_PI_INSTALL_COMMAND,
        hasNote: true,
      },
    ],
  },
  {
    key: "linkedLink",
    when: { host: "linked" },
    steps: [
      { key: "open", hasNote: true },
      { key: "signIn" },
      { key: "enterCode", hasNote: true },
      {
        key: "terminal",
        code: "sudo mault link",
        hasExpectedResult: true,
        hasTroubleshooting: true,
      },
    ],
  },
  {
    key: "linkedScan",
    when: { host: "linked" },
    steps: [
      { key: "select" },
      { key: "calibrate", hasNote: true },
      { key: "scan", hasNote: true },
    ],
  },
  {
    key: "linkedMaintain",
    when: { host: "linked" },
    steps: [
      { key: "update", code: "sudo mault update", hasNote: true },
      { key: "osUpdates", code: "sudo mault os-updates" },
      { key: "relink", code: "sudo mault link", hasNote: true },
      { key: "selfHost", code: "sudo mault hosting self", hasNote: true },
    ],
  },
  {
    key: "piInstall",
    when: { host: "pi" },
    steps: [
      {
        key: "flash",
        code: SELF_HOST_PI_RELEASE_URL,
        hasNote: true,
        when: { board: "raspberry-pi" },
      },
      {
        key: "config",
        code: SELF_HOST_PI_BOOT_CONFIG,
        hasNote: true,
        when: { board: "raspberry-pi" },
      },
      { key: "boot", hasNote: true, when: { board: "raspberry-pi" } },
      {
        key: "installOther",
        code: SELF_HOST_PI_INSTALL_COMMAND,
        hasNote: true,
      },
      { key: "services", kind: "info", hasNote: true },
      { key: "security", kind: "info" },
      { key: "settings", kind: "info", hasNote: true },
    ],
  },
  {
    key: "piOpen",
    when: { host: "pi" },
    steps: [
      {
        key: "address",
        code: "sudo mault urls",
        hasNote: true,
        hasExpectedResult: true,
      },
      { key: "account" },
      { key: "game", hasNote: true },
      { key: "scan" },
    ],
  },
  {
    key: "piPrices",
    when: { host: "pi" },
    steps: [
      {
        key: "firstPull",
        code: "sudo mault prices",
        hasNote: true,
        hasExpectedResult: true,
      },
      {
        key: "check",
        code: "sudo systemctl --user -M mault-service@ list-timers mault-prices.timer",
        hasExpectedResult: true,
      },
    ],
  },
  {
    key: "piMaintain",
    when: { host: "pi" },
    steps: [
      { key: "update", code: "sudo mault update", hasNote: true },
      {
        key: "reinstall",
        code: SELF_HOST_PI_INSTALL_COMMAND,
        hasNote: true,
      },
      { key: "osUpdates", code: "sudo mault os-updates" },
      { key: "hosting", code: "sudo mault hosting mault.xyz", hasNote: true },
      {
        key: "backup",
        code: "sudo -u postgres pg_dump mault > mault-backup.sql",
        hasNote: true,
      },
    ],
  },
  {
    key: "firstRun",
    when: { host: ["compose", "coolify"] },
    steps: [
      { key: "signUp", hasNote: true, when: { auth: "local" } },
      { key: "signUpNeon", when: { auth: "neon" } },
      {
        key: "adminNeon",
        code: "UPDATE neon_auth.user SET role = 'admin'\nWHERE email = 'you@example.com';",
        when: { auth: "neon" },
      },
      {
        key: "catalogs",
        code: `${SELF_HOST_CLI} catalogs`,
        hasExpectedResult: true,
        when: { host: "compose" },
      },
      {
        key: "catalogsCoolify",
        code: `${IMPORT_CARD_CATALOGS} --games=mtg --languages=en`,
        when: { host: "coolify" },
      },
      { key: "game" },
      {
        key: "admins",
        code: "INSERT INTO platform_user_roles (user_id, role)\nVALUES ('<own_auth_users.id>', 'admin')\nON CONFLICT (user_id) DO UPDATE SET role = 'admin';",
        when: { auth: "local" },
      },
    ],
  },
  {
    key: "prices",
    when: { host: ["compose", "coolify"] },
    steps: [
      {
        key: "nightly",
        code: `${SELF_HOST_CLI} logs jobs`,
        hasNote: true,
        when: { host: "compose" },
      },
      {
        key: "coolify",
        code: "node packages/server/dist/scripts/sync-prices.js",
        hasNote: true,
        when: { host: "coolify" },
      },
      {
        key: "coolifyCatalogs",
        code: `${IMPORT_CARD_CATALOGS} --update`,
        when: { host: "coolify" },
      },
    ],
  },
  {
    key: "optional",
    when: { host: ["compose", "coolify"] },
    steps: [
      {
        key: "discord",
        code: `${SELF_HOST_CLI} setup`,
        when: { host: "compose" },
      },
      { key: "discordCoolify", when: { host: "coolify" } },
      { key: "storage" },
      {
        key: "email",
        code: `${SELF_HOST_CLI} setup`,
        when: { host: "compose", auth: "local" },
      },
      { key: "emailCoolify", when: { host: "coolify", auth: "local" } },
      { key: "wifi" },
    ],
  },
  {
    key: "maintain",
    when: { host: ["compose", "coolify"] },
    steps: [
      {
        key: "migrateNeon",
        code: `git pull\npnpm install\n${NEON_MIGRATE}`,
        when: { host: "coolify", auth: "neon" },
      },
      {
        key: "update",
        code: `${SELF_HOST_CLI} update`,
        when: { host: "compose" },
      },
      { key: "updateCoolify", when: { host: "coolify" } },
      {
        key: "backup",
        code: `${SELF_HOST_CLI} backup`,
        when: { host: "compose", auth: "local" },
      },
      {
        key: "backupCoolify",
        when: { host: "coolify", auth: "local" },
      },
      { key: "backupNeon", kind: "info", when: { auth: "neon" } },
      { key: "secrets", kind: "info", when: { auth: "local" } },
      {
        key: "uninstall",
        code: `${SELF_HOST_CLI} uninstall`,
        when: { host: "compose" },
      },
    ],
  },
];

export const SELF_HOST_COMMAND_GROUPS: SelfHostCommandGroup[] = [
  {
    key: "cliRun",
    when: { host: "compose" },
    commands: [
      { key: "status", command: `${SELF_HOST_CLI} status` },
      { key: "logs", command: `${SELF_HOST_CLI} logs server` },
      { key: "start", command: `${SELF_HOST_CLI} start` },
      { key: "stop", command: `${SELF_HOST_CLI} stop` },
    ],
  },
  {
    key: "cliChange",
    when: { host: "compose" },
    commands: [
      { key: "setup", command: `${SELF_HOST_CLI} setup` },
      { key: "catalogs", command: `${SELF_HOST_CLI} catalogs` },
      { key: "catalogsList", command: `${SELF_HOST_CLI} catalogs list` },
      { key: "catalogsUpdate", command: `${SELF_HOST_CLI} catalogs update` },
      { key: "update", command: `${SELF_HOST_CLI} update` },
      { key: "updateTag", command: `${SELF_HOST_CLI} update --tag v1.2.3` },
    ],
  },
  {
    key: "cliData",
    when: { host: "compose" },
    commands: [
      {
        key: "backup",
        command: `${SELF_HOST_CLI} backup`,
        when: { auth: "local" },
      },
      { key: "uninstall", command: `${SELF_HOST_CLI} uninstall` },
      { key: "help", command: `${SELF_HOST_CLI} --help` },
    ],
  },
  {
    key: "check",
    when: { host: SELF_HOST_BOARD_HOSTS },
    commands: [
      { key: "status", command: "sudo mault status" },
      { key: "urls", command: "sudo mault urls" },
      { key: "version", command: "sudo mault version" },
      { key: "link", command: "sudo mault link", when: { host: "linked" } },
      { key: "help", command: "sudo mault help" },
    ],
  },
  {
    key: "logs",
    when: { host: SELF_HOST_BOARD_HOSTS },
    commands: [
      { key: "api", command: "sudo mault logs" },
      { key: "camera", command: "sudo mault logs camera" },
      {
        key: "controller",
        command: "sudo mault logs controller",
        when: { sorter: "gpio" },
      },
      { key: "update", command: "sudo mault logs update" },
      { key: "setup", command: "sudo mault logs setup" },
    ],
  },
  {
    key: "services",
    when: { host: SELF_HOST_BOARD_HOSTS },
    commands: [
      { key: "start", command: "sudo mault start" },
      { key: "stop", command: "sudo mault stop" },
      { key: "restart", command: "sudo mault restart" },
      { key: "reboot", command: "sudo reboot" },
    ],
  },
  {
    key: "updates",
    when: { host: SELF_HOST_BOARD_HOSTS },
    commands: [
      { key: "update", command: "sudo mault update" },
      {
        key: "bundle",
        command: "sudo mault update --bundle mault-pi-arm64.tar.gz",
      },
      { key: "osUpdates", command: "sudo mault os-updates" },
    ],
  },
  {
    key: "change",
    when: { host: SELF_HOST_BOARD_HOSTS },
    commands: [
      { key: "sorterUsb", command: "sudo mault sorter usb" },
      {
        key: "sorterBuiltin",
        command: "sudo mault sorter builtin raspberry-pi",
        when: { board: "raspberry-pi" },
      },
      {
        key: "sorterBuiltin",
        command: "sudo mault sorter builtin orange-pi-zero4",
        when: { board: "orange-pi-zero4" },
      },
      {
        key: "hostingSelf",
        command: "sudo mault hosting self",
        when: { host: "linked" },
      },
      {
        key: "hostingLinked",
        command: "sudo mault hosting mault.xyz",
        when: { host: "pi" },
      },
      {
        key: "linkWait",
        command: "sudo mault link --wait",
        when: { host: "linked" },
      },
    ],
  },
  {
    key: "data",
    when: { host: "pi" },
    commands: [
      { key: "prices", command: "sudo mault prices" },
      {
        key: "priceTimer",
        command:
          "sudo systemctl --user -M mault-service@ list-timers mault-prices.timer",
      },
      {
        key: "backup",
        command: "sudo -u postgres pg_dump mault > mault-backup.sql",
      },
    ],
  },
];
