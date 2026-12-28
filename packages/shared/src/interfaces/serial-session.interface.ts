export interface SerialSessionTransport {
  write(data: Uint8Array): Promise<void>;
  onData(listener: (chunk: Uint8Array) => void): void;
}

export interface SerialTextDecoder {
  decode(chunk: Uint8Array): string;
}

export interface SerialSessionOptions {
  createDecoder: () => SerialTextDecoder;
  encodeText: (text: string) => Uint8Array;
  maxCommLogEntries: number;
}

export interface SerialRequestResult {
  sent: boolean;
  line: string;
}

export interface PendingSerialReply {
  seq: number | null;
  resolve: (line: string) => void;
}

export interface CommLogEntry {
  direction: "sent" | "received" | "connected" | "disconnected" | "restarted";
  text: string;
  timestamp: number;
}

export interface RouteOptions {
  feedNext?: boolean;
  requireLoadedCard?: boolean;
  firmwareChecksLoadedCard?: boolean;
  announceModuleOneClear?: boolean;
  overlap?: boolean;
  acceptsNextRouteAfterFeed?: boolean;
}

export interface SkippedRouteResponse {
  skipped: true;
}

export interface NoLoadedCardRouteResponse {
  noLoadedCard: true;
}

export interface SerialRouteQueue {
  tail: Promise<unknown>;
  settled: Promise<unknown>;
  pending: number;
  hasFailedRoute: boolean;
}

export type SerialReply = Record<string, unknown>;

export type SerialMessageListener = (message: unknown) => void;

export type SerialBootBannerHandler = (message: unknown) => boolean;

export type SorterRouteRequest = (
  command: object,
  timeoutMs: number,
) => Promise<SerialReply | null>;

export type RouteReplyOutcome =
  | { kind: "noReply" }
  | { kind: "stopped" }
  | { kind: "skipped" }
  | { kind: "noLoadedCard" }
  | { kind: "hopperEmpty" }
  | { kind: "jam"; module: number }
  | { kind: "error"; message: string }
  | { kind: "routed"; fedNext: boolean };

export type FeedReplyOutcome =
  | { kind: "noReply" }
  | { kind: "stopped" }
  | { kind: "hopperEmpty" }
  | { kind: "error"; message: string }
  | { kind: "noCardDetected" }
  | { kind: "cardArrived" };

export interface FeedReplyOptions {
  ignoreIrSensors?: boolean;
}
