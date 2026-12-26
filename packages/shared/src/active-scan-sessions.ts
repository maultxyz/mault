import type { ActiveScanSession } from "./interfaces/scanner.interface";

export function activeScanSessionsByOrg(sessions: readonly ActiveScanSession[]): ActiveScanSession[][] {
  const groups = new Map<string, ActiveScanSession[]>();
  for (const session of sessions) {
    const group = groups.get(session.orgId);
    if (group) group.push(session);
    else groups.set(session.orgId, [session]);
  }
  return [...groups.values()];
}
