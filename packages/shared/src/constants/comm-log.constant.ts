import type { CommLogEntry } from "../interfaces/serial-session.interface";

export const COMM_LOG_MARKER_LABELS: Partial<
  Record<CommLogEntry["direction"], string>
> = {
  connected: "New connection",
  disconnected: "Disconnected",
  restarted: "Sorter restarted",
};
