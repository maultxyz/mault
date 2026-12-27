import {
  MACHINE_NAME_MAX_LENGTH,
  binFillDisplayCapacity,
  machineBinFillFromCounts,
  claimedLocationBesideOtherBins,
  scanBinCapacity,
  type MachineAttention,
  type MachineRunState,
  type MachineStatusInput,
  type MachineWorkflowStep,
  type PiScanSessionState,
} from "@magic-vault/shared";
import type { PiScanMachineSource, PiScanRunContext } from "../interfaces/pi-scan";

function runStateOf(state: PiScanSessionState): {
  runState: MachineRunState;
  attention: MachineAttention | null;
} {
  if (state.emergencyStopped) {
    return { runState: "attention", attention: { kind: "emergencyStopped" } };
  }
  if (state.phase === "error") {
    return {
      runState: "attention",
      attention: { kind: "scannerError", detail: state.message ?? undefined },
    };
  }
  if (state.phase === "paused" && state.message) {
    return { runState: "attention", attention: { kind: "scannerError", detail: state.message } };
  }
  if (state.phase === "running") return { runState: "running", attention: null };
  if (state.phase === "paused") return { runState: "paused", attention: null };
  if (state.phase === "stopped") return { runState: "stopped", attention: null };
  return { runState: "idle", attention: null };
}

function binFillOf(context: PiScanRunContext) {
  const stackOf = (binNumber: number) => ({
    cardCount: context.counts.get(binNumber) ?? 0,
    storageBatchStarts: context.storageBatchStarts?.get(binNumber) ?? [],
  });
  const binInSharedLocation = (binNumber: number) => {
    const bin = context.configs.find((config) => config.binNumber === binNumber);
    return bin
      ? { ...bin, claimedStorageLocation: claimedLocationBesideOtherBins(bin, context.configs, stackOf) }
      : { isCatchAll: false };
  };
  return machineBinFillFromCounts(
    context.configs,
    (binNumber) => context.counts.get(binNumber) ?? 0,
    (binNumber) =>
      binFillDisplayCapacity(
        scanBinCapacity(
          context.heights.get(binNumber),
          context.cardThickness,
          context.set,
          binInSharedLocation(binNumber),
          stackOf(binNumber).storageBatchStarts,
        ),
        context.set,
        context.configs,
        binNumber,
      ),
  );
}

export function piScanMachineStatusInput(
  { state, context, cameraId }: PiScanMachineSource,
  name: string,
  workflowStep: MachineWorkflowStep | null,
): MachineStatusInput {
  const { runState, attention } = runStateOf(state);
  const isActive = state.phase === "running" || state.phase === "paused";
  return {
    name: name.slice(0, MACHINE_NAME_MAX_LENGTH) || "Raspberry Pi",
    deviceGuid: context?.deviceGuid ?? null,
    collectionGuid: state.collectionGuid,
    collectionName: context?.collectionName ?? null,
    runState,
    attention,
    isEmergencyStopped: !!state.emergencyStopped,
    canPause: state.phase === "running" && !state.stopping,
    canResume: state.phase === "paused" && !state.stopping && !state.emergencyStopped,
    canEmergencyStop: isActive && !state.emergencyStopped,
    sessionScanCount: state.cardsScanned,
    presetName: context?.set.name ?? null,
    workflowStep,
    binFill: context ? binFillOf(context) : null,
    hasCamera: isActive && (!!cameraId || !!context),
    lastCard: state.lastCard
      ? { name: state.lastCard.name, binNumber: state.lastCard.binNumber, matched: state.lastCard.matched }
      : null,
  };
}
