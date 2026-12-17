import {
  ROUTE_TIMEOUT_MODULE_PATTERN,
  SERIAL_BUSY_ERROR,
  SERIAL_FED_EVENT,
  SERIAL_FEED_TIMEOUT_ERROR_PREFIX,
  SERIAL_JAM_ERROR,
  SERIAL_MODULE_ONE_CLEAR_EVENT,
  SERIAL_READY_STATUS,
  SERIAL_RESET_REASONS,
  SERIAL_RETRACTED_STATUS,
  SERIAL_ROLLBACK_OFF_ERROR,
  SERIAL_SERVO_DRIVER_MISSING,
  SERIAL_STOPPED_ERROR,
} from "./constants/firmware.constant";
import type {
  RetractCardOutcome,
  SerialResetReason,
} from "./interfaces/firmware.interface";
import type {
  FeedReplyOptions,
  FeedReplyOutcome,
  RouteReplyOutcome,
} from "./interfaces/serial-session.interface";

function asFields(message: unknown): Record<string, unknown> | null {
  return typeof message === "object" && message !== null
    ? (message as Record<string, unknown>)
    : null;
}

export function parseSerialReply(
  line: string | null | undefined,
): Record<string, unknown> | null {
  if (!line) return null;
  try {
    const value: unknown = JSON.parse(line);
    return Array.isArray(value) ? null : asFields(value);
  } catch {
    return null;
  }
}

export function isUnsolicitedSerialMessage(message: unknown): boolean {
  const fields = asFields(message);
  if (!fields) return false;
  return typeof fields.event === "string" || fields.error === SERIAL_JAM_ERROR;
}

export function isBusyResponse(message: unknown): boolean {
  return asFields(message)?.error === SERIAL_BUSY_ERROR;
}

export function isEmergencyStopReply(message: unknown): boolean {
  return asFields(message)?.error === SERIAL_STOPPED_ERROR;
}

export function isFedEvent(message: unknown): message is Record<string, unknown> {
  return asFields(message)?.event === SERIAL_FED_EVENT;
}

export function isModuleOneClearEvent(message: unknown): boolean {
  return asFields(message)?.event === SERIAL_MODULE_ONE_CLEAR_EVENT;
}

export function isFailedRouteResponse(response: unknown): boolean {
  const fields = asFields(response);
  return (
    !fields ||
    "error" in fields ||
    fields.skipped === true ||
    fields.noLoadedCard === true
  );
}

export function withSeq(
  data: string,
  seq: number,
): { text: string; seq: number | null } {
  try {
    const parsed: unknown = JSON.parse(data);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { text: `${JSON.stringify({ seq, ...parsed })}\n`, seq };
    }
  } catch {}
  const line = data.trimEnd();
  return { text: `${line}\n`, seq: null };
}

export function replySeq(message: unknown): number | null {
  const seq = asFields(message)?.seq;
  return typeof seq === "number" ? seq : null;
}

export function isBootBanner(message: unknown): boolean {
  return (
    asFields(message)?.status === SERIAL_READY_STATUS &&
    replySeq(message) === null
  );
}

export function statusUptimeMs(message: unknown): number | null {
  const uptime = asFields(message)?.uptimeMs;
  return typeof uptime === "number" ? uptime : null;
}

export function statusResetReason(message: unknown): SerialResetReason | null {
  const reason = asFields(message)?.resetReason;
  if (typeof reason !== "string") return null;
  return (SERIAL_RESET_REASONS as readonly string[]).includes(reason)
    ? (reason as SerialResetReason)
    : "other";
}

export function isServoDriverMissing(message: unknown): boolean {
  return asFields(message)?.servoDriver === SERIAL_SERVO_DRIVER_MISSING;
}

export function isFeedTimeoutReply(
  reply: Record<string, unknown> | null,
): boolean {
  if (!reply || reply.empty === true) return false;
  if (reply.detected === false) return true;
  return (
    typeof reply.error === "string" &&
    reply.error.startsWith(SERIAL_FEED_TIMEOUT_ERROR_PREFIX)
  );
}

export async function feedWithRetries<TResult>(
  feedOnce: () => Promise<TResult>,
  replyOf: (result: TResult) => Record<string, unknown> | null,
  retryCount: number,
  isStopRequested: () => boolean = () => false,
): Promise<TResult> {
  let result = await feedOnce();
  for (
    let retry = 0;
    retry < retryCount &&
    isFeedTimeoutReply(replyOf(result)) &&
    !isStopRequested();
    retry++
  ) {
    result = await feedOnce();
  }
  return result;
}

export function rollerCleaningStartCommand(feederSpeed: number) {
  return { feederValue: feederSpeed };
}

export const ROLLER_CLEANING_STOP_COMMAND = { feederStop: true } as const;

export function retractCardOutcome(
  reply: Record<string, unknown> | null,
): RetractCardOutcome {
  if (reply?.status === SERIAL_RETRACTED_STATUS) return "retracted";
  if (reply?.error === SERIAL_ROLLBACK_OFF_ERROR) return "rollback_off";
  return "failed";
}

export function detectedModuleCount(
  reply: Record<string, unknown> | null,
): number | null {
  if (reply?.status !== "ok") return null;
  const modules = reply.modules;
  return typeof modules === "number" && Number.isInteger(modules) && modules >= 0
    ? modules
    : null;
}

export function classifyRouteReply(reply: unknown): RouteReplyOutcome {
  const fields = asFields(reply);
  if (!fields) return { kind: "noReply" };
  if (isEmergencyStopReply(fields)) return { kind: "stopped" };
  if (fields.skipped) return { kind: "skipped" };
  if (fields.noLoadedCard) return { kind: "noLoadedCard" };
  if (fields.empty) return { kind: "hopperEmpty" };
  if (fields.error) {
    const message = String(fields.error);
    const jam = message.match(ROUTE_TIMEOUT_MODULE_PATTERN);
    return jam
      ? { kind: "jam", module: Number(jam[1]) }
      : { kind: "error", message };
  }
  return { kind: "routed", fedNext: !!fields.fedNext };
}

export function classifyFeedReply(
  reply: unknown,
  options: FeedReplyOptions = {},
): FeedReplyOutcome {
  const fields = asFields(reply);
  if (!fields) return { kind: "noReply" };
  if (isEmergencyStopReply(fields)) return { kind: "stopped" };
  if (fields.empty && !options.ignoreIrSensors) return { kind: "hopperEmpty" };
  if (fields.error) return { kind: "error", message: String(fields.error) };
  if (fields.detected === false && !options.ignoreIrSensors) {
    return { kind: "noCardDetected" };
  }
  return { kind: "cardArrived" };
}
