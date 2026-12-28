import { randomUUID } from "crypto";
import { createConnection, type Socket } from "net";
import path from "path";
import {
  DISCORD_IPC_HEADER_BYTES,
  DISCORD_IPC_MAX_FRAME_BYTES,
  DISCORD_IPC_OPCODES,
  DISCORD_IPC_READY_TIMEOUT_MS,
  DISCORD_IPC_RETRY_MS,
  DISCORD_IPC_SOCKET_COUNT,
  DISCORD_IPC_UPDATE_INTERVAL_MS,
  DISCORD_LINUX_SOCKET_DIRECTORIES,
  DISCORD_RPC_VERSION,
} from "./constants/discord";
import type { DiscordActivity, DiscordActivityClient, DiscordIpcFrame } from "./interfaces/discord";

function discordSocketPaths(): string[] {
  const socketNames = Array.from({ length: DISCORD_IPC_SOCKET_COUNT }, (_, index) => `discord-ipc-${index}`);
  if (process.platform === "win32") return socketNames.map((name) => `\\\\?\\pipe\\${name}`);
  const { XDG_RUNTIME_DIR, TMPDIR, TMP, TEMP } = process.env;
  const runtimeDirectory = XDG_RUNTIME_DIR || TMPDIR || TMP || TEMP || "/tmp";
  return DISCORD_LINUX_SOCKET_DIRECTORIES.flatMap((directory) =>
    socketNames.map((name) => path.join(runtimeDirectory, directory, name)),
  );
}

function encodeFrame(opcode: number, payload: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(payload));
  const header = Buffer.alloc(DISCORD_IPC_HEADER_BYTES);
  header.writeInt32LE(opcode, 0);
  header.writeInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

function createFrameReader(onFrame: (frame: DiscordIpcFrame) => void) {
  let unread = Buffer.alloc(0);
  return (chunk: Buffer) => {
    unread = Buffer.concat([unread, chunk]);
    while (unread.length >= DISCORD_IPC_HEADER_BYTES) {
      const bodyLength = unread.readInt32LE(4);
      if (bodyLength < 0 || bodyLength > DISCORD_IPC_MAX_FRAME_BYTES) {
        throw new Error(`Unexpected Discord frame length: ${bodyLength}`);
      }
      const frameLength = DISCORD_IPC_HEADER_BYTES + bodyLength;
      if (unread.length < frameLength) return;
      const opcode = unread.readInt32LE(0);
      const payload = JSON.parse(unread.toString("utf8", DISCORD_IPC_HEADER_BYTES, frameLength));
      unread = unread.subarray(frameLength);
      onFrame({ opcode, payload });
    }
  };
}

function connectTo(socketPath: string): Promise<Socket | null> {
  return new Promise((resolve) => {
    const socket = createConnection(socketPath);
    socket.once("connect", () => {
      socket.removeAllListeners("error");
      resolve(socket);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(null);
    });
  });
}

async function connectToDiscord(): Promise<Socket | null> {
  for (const socketPath of discordSocketPaths()) {
    const socket = await connectTo(socketPath);
    if (socket) return socket;
  }
  return null;
}

export function createDiscordActivityClient(applicationId: string): DiscordActivityClient {
  let wantedActivity: DiscordActivity | null = null;
  let sentActivity: string | null = null;
  let lastSentAt = 0;
  let socket: Socket | null = null;
  let isReady = false;
  let isConnecting = false;
  let retryTimer: NodeJS.Timeout | null = null;
  let updateTimer: NodeJS.Timeout | null = null;

  const clearTimers = () => {
    if (retryTimer) clearTimeout(retryTimer);
    if (updateTimer) clearTimeout(updateTimer);
    retryTimer = null;
    updateTimer = null;
  };

  const connectLater = () => {
    if (retryTimer || !wantedActivity) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void connect();
    }, DISCORD_IPC_RETRY_MS);
  };

  const sendWantedActivity = () => {
    if (!socket || !isReady || !wantedActivity || updateTimer) return;
    const serializedActivity = JSON.stringify(wantedActivity);
    if (serializedActivity === sentActivity) return;
    const waitMs = lastSentAt + DISCORD_IPC_UPDATE_INTERVAL_MS - Date.now();
    if (waitMs > 0) {
      updateTimer = setTimeout(() => {
        updateTimer = null;
        sendWantedActivity();
      }, waitMs);
      return;
    }
    sentActivity = serializedActivity;
    lastSentAt = Date.now();
    socket.write(
      encodeFrame(DISCORD_IPC_OPCODES.frame, {
        cmd: "SET_ACTIVITY",
        args: { pid: process.pid, activity: wantedActivity },
        nonce: randomUUID(),
      }),
    );
  };

  const connect = async () => {
    if (socket || isConnecting) return;
    isConnecting = true;
    const connected = await connectToDiscord();
    isConnecting = false;
    if (!connected) return connectLater();
    if (!wantedActivity) {
      connected.destroy();
      return;
    }
    socket = connected;
    const readyTimeout = setTimeout(() => connected.destroy(), DISCORD_IPC_READY_TIMEOUT_MS);
    const readFrames = createFrameReader(({ opcode, payload }) => {
      if (opcode === DISCORD_IPC_OPCODES.ping) {
        connected.write(encodeFrame(DISCORD_IPC_OPCODES.pong, payload));
      } else if (opcode === DISCORD_IPC_OPCODES.close) {
        console.error("[discord] connection refused:", payload.message);
        connected.destroy();
      } else if (payload.evt === "ERROR") {
        console.error("[discord] activity refused:", payload.data?.message);
      } else if (payload.evt === "READY") {
        clearTimeout(readyTimeout);
        isReady = true;
        sendWantedActivity();
      }
    });
    connected.on("data", (chunk) => {
      try {
        readFrames(chunk);
      } catch (error) {
        console.error("[discord] unreadable reply:", error);
        connected.destroy();
      }
    });
    connected.on("error", () => connected.destroy());
    connected.on("close", () => {
      clearTimeout(readyTimeout);
      if (socket !== connected) return;
      socket = null;
      isReady = false;
      sentActivity = null;
      connectLater();
    });
    connected.write(
      encodeFrame(DISCORD_IPC_OPCODES.handshake, { v: DISCORD_RPC_VERSION, client_id: applicationId }),
    );
  };

  return {
    setActivity: (activity) => {
      wantedActivity = activity;
      if (activity) {
        if (socket) sendWantedActivity();
        else if (!retryTimer) void connect();
        return;
      }
      clearTimers();
      const connected = socket;
      socket = null;
      isReady = false;
      sentActivity = null;
      connected?.destroy();
    },
  };
}
