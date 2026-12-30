import { COMM_LOG_MARKER_LABELS } from "./constants/comm-log.constant";
import type { CommLogEntry } from "./interfaces/serial-session.interface";

export function formatCommLog(entries: CommLogEntry[]): string {
  const lines = [
    "Mault Device Communication Log",
    `Generated: ${new Date().toISOString()}`,
    "",
  ];
  for (const entry of entries) {
    if (COMM_LOG_MARKER_LABELS[entry.direction]) {
      lines.push(
        "",
        `===== [${new Date(entry.timestamp).toISOString()}] ${COMM_LOG_MARKER_LABELS[entry.direction]} (${entry.text}) =====`,
      );
      continue;
    }
    const arrow = entry.direction === "sent" ? "→" : "←";
    lines.push(
      `[${new Date(entry.timestamp).toISOString()}] ${arrow} ${entry.text}`,
    );
  }
  return lines.join("\n");
}
