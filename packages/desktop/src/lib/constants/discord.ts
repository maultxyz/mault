export const DISCORD_PRESENCE_CHANNEL = "discord:presence";
export const DISCORD_APP_ID_ENV = "MAULT_DESKTOP_DISCORD_APP_ID";
export const DISCORD_APP_ID_PATTERN = /^\d{17,20}$/;

export const DISCORD_RPC_VERSION = 1;
export const DISCORD_IPC_OPCODES = { handshake: 0, frame: 1, close: 2, ping: 3, pong: 4 } as const;
export const DISCORD_IPC_HEADER_BYTES = 8;
export const DISCORD_IPC_MAX_FRAME_BYTES = 1024 * 1024;
export const DISCORD_IPC_SOCKET_COUNT = 10;
export const DISCORD_LINUX_SOCKET_DIRECTORIES = [
  "",
  "app/com.discordapp.Discord",
  ".flatpak/com.discordapp.Discord/xdg-run",
  "snap.discord",
];

export const DISCORD_IPC_READY_TIMEOUT_MS = 10_000;
export const DISCORD_IPC_RETRY_MS = 60_000;
export const DISCORD_IPC_UPDATE_INTERVAL_MS = 15_000;

export const DISCORD_ACTIVITY_TEXT_MIN_LENGTH = 2;
export const DISCORD_ACTIVITY_TEXT_MAX_LENGTH = 128;
export const DISCORD_ACTIVITY_IMAGE_URL = "https://mault.xyz/icon/icon-512.png";
export const DISCORD_ACTIVITY_LINK = { label: "mault.xyz", url: "https://mault.xyz" };
