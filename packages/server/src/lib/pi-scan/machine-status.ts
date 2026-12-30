import { hostname } from "node:os";
import {
  MACHINE_PI_HOST_POLL_MS,
  MACHINE_STATUS_HEARTBEAT_MS,
  PI_HOST_MACHINE_ID,
  machineProgressWaitMs,
  machineWorkflowStep,
  type MachineStatusInput,
  type MachineWorkflowStep,
} from "@magic-vault/shared";
import { authQuery } from "../../db";
import { publishMachineStatus } from "../machine-status";
import { isPiHost } from "../pi-host";
import { loadPresetWorkflows } from "../preset-workflows";
import { getPiScanMachineSource, listPiScanSessionOrgIds } from "./session";
import { piScanMachineStatusInput } from "./machine-status-input";
import type { PiScanRunContext } from "../interfaces/pi-scan";

const publishedByOrg = new Map<string, { signature: string; status: MachineStatusInput; publishedAt: number }>();
const workflowStepByKey = new Map<string, MachineWorkflowStep | null>();
const workflowStepLoads = new Set<string>();

function workflowStepFor(orgId: string, context: PiScanRunContext, jwtClaims: string) {
  const key = `${orgId}:${context.gameGuid}:${context.set.guid}`;
  if (workflowStepByKey.has(key)) return workflowStepByKey.get(key) ?? null;
  if (!workflowStepLoads.has(key)) {
    workflowStepLoads.add(key);
    void authQuery(jwtClaims, (tx) => loadPresetWorkflows(tx, orgId))
      .then((workflows) => workflowStepByKey.set(key, machineWorkflowStep(workflows, context.gameGuid)))
      .catch(() => workflowStepByKey.set(key, null))
      .finally(() => workflowStepLoads.delete(key));
  }
  return null;
}

export function buildPiHostMachineStatus(orgId: string): MachineStatusInput | null {
  const source = getPiScanMachineSource(orgId);
  if (!source) return null;
  const workflowStep = source.context ? workflowStepFor(orgId, source.context, source.jwtClaims) : null;
  return piScanMachineStatusInput(source, hostname(), workflowStep);
}

function publishChangedPiHostStatuses() {
  const now = Date.now();
  for (const orgId of listPiScanSessionOrgIds()) {
    const status = buildPiHostMachineStatus(orgId);
    if (!status) continue;
    const signature = JSON.stringify(status);
    const previous = publishedByOrg.get(orgId);
    if (
      previous &&
      previous.signature === signature &&
      now - previous.publishedAt < MACHINE_STATUS_HEARTBEAT_MS
    )
      continue;
    if (machineProgressWaitMs(previous ?? null, status, now) > 0) continue;
    publishMachineStatus(orgId, PI_HOST_MACHINE_ID, "piHost", status);
    publishedByOrg.set(orgId, { signature, status, publishedAt: now });
  }
}

export function startPiHostMachineStatusPublisher(): void {
  if (!isPiHost()) return;
  setInterval(publishChangedPiHostStatuses, MACHINE_PI_HOST_POLL_MS).unref();
}
