import { parseSerialReply } from "./serial-protocol";
import type {
  ToFCalibrationSnapshot,
  ToFRange,
  ToFRangeRequest,
  ToFRanges,
  ToFReadings,
} from "./interfaces/tof-ranges.interface";

export const TOF_RANGE_MIN_MM = 4;
export const TOF_RANGE_MAX_MM = 15;
export const TOF_RANGE_DEFAULT_LOWER_MM = 5;
export const TOF_RANGE_DEFAULT_UPPER_MM = 8;
export const TOF_NO_TARGET_MM_THRESHOLD = 8000;

function parseToFDistance(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export async function readToFReadings(
  request: ToFRangeRequest,
): Promise<ToFReadings | null> {
  const result = await request({ readToF: true }, 2000);
  const reply = parseSerialReply(result.line);
  if (!result.sent || reply?.status !== "ok" || !Array.isArray(reply.mm)) {
    return null;
  }
  return {
    modules: (reply.mm as unknown[]).map(parseToFDistance),
    hopperMm: parseToFDistance(reply.hopperMm),
  };
}

export function isToFDistanceDetected(
  mm: number | null,
  range: ToFRange | undefined,
  rangesEnabled: boolean,
): boolean | null {
  if (!range?.tof || typeof mm !== "number" || !Number.isFinite(mm)) {
    return null;
  }
  if (mm >= TOF_NO_TARGET_MM_THRESHOLD) return false;
  if (!rangesEnabled) return null;
  return mm >= range.lower && mm <= range.upper;
}

function isToFRange(value: unknown): value is ToFRange {
  if (!value || typeof value !== "object") return false;
  const range = value as Record<string, unknown>;
  return (
    typeof range.tof === "boolean" &&
    typeof range.lower === "number" &&
    Number.isInteger(range.lower) &&
    typeof range.upper === "number" &&
    Number.isInteger(range.upper) &&
    range.lower >= TOF_RANGE_MIN_MM &&
    range.upper <= TOF_RANGE_MAX_MM &&
    range.lower <= range.upper
  );
}

function parseToFRange(value: unknown): ToFRange | null {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const range = { tof: value[0], lower: value[1], upper: value[2] };
  return isToFRange(range) ? range : null;
}

export async function readToFRanges(request: ToFRangeRequest): Promise<ToFRanges | null> {
  const result = await request({ getToFRanges: true });
  const reply = parseSerialReply(result.line);
  if (reply?.error === "unknown command") return null;
  if (
    !result.sent ||
    reply?.status !== "ok" ||
    typeof reply.enabled !== "boolean" ||
    !Array.isArray(reply.modules)
  ) {
    throw new Error("Could not read ToF sensor ranges");
  }
  const modules: ToFRange[] = [];
  for (const value of reply.modules as unknown[]) {
    const range = parseToFRange(value);
    if (!range) throw new Error("Could not read ToF sensor ranges");
    modules.push(range);
  }
  const hopper = parseToFRange(reply.hopper);
  if (!hopper) throw new Error("Could not read ToF sensor ranges");
  return { enabled: reply.enabled, modules, hopper };
}

export async function enableToFRanges(request: ToFRangeRequest): Promise<void> {
  const result = await request({ enableToFRanges: true });
  if (!result.sent || parseSerialReply(result.line)?.status !== "ok") {
    throw new Error("Could not enable ToF sensor ranges");
  }
}

export async function activateToFRangesWhenDetected(request: ToFRangeRequest): Promise<ToFRanges | null> {
  const ranges = await readToFRanges(request);
  if (!ranges || ranges.enabled || (!ranges.hopper.tof && !ranges.modules.some((range) => range.tof))) {
    return ranges;
  }
  await enableToFRanges(request);
  return { ...ranges, enabled: true };
}

export async function saveToFRange(
  request: ToFRangeRequest,
  module: number,
  lower: number,
  upper: number,
): Promise<void> {
  if (!Number.isInteger(module) || module < 0 || module > 10 || !isToFRange({ tof: true, lower, upper })) {
    throw new Error("Invalid ToF sensor range");
  }
  const result = await request({ setToFRange: { module, lower, upper } });
  if (!result.sent || parseSerialReply(result.line)?.status !== "ok") {
    throw new Error("Could not save ToF sensor range");
  }
}

function replaceToFRange(ranges: ToFRanges, module: number, range: ToFRange): ToFRanges {
  return module === 0
    ? { ...ranges, hopper: range }
    : { ...ranges, modules: ranges.modules.map((item, index) => index === module - 1 ? range : item) };
}

function rangeAt(ranges: ToFRanges, module: number): ToFRange | undefined {
  return module === 0 ? ranges.hopper : ranges.modules[module - 1];
}

export function isToFCalibrationDirty(snapshot: ToFCalibrationSnapshot): boolean {
  if (!snapshot.saved || !snapshot.draft) return false;
  const saved = snapshot.saved;
  const changed = (range: ToFRange, index: number) => {
    const original = rangeAt(saved, index);
    return range.tof && !!original && (range.lower !== original.lower || range.upper !== original.upper);
  };
  return changed(snapshot.draft.hopper, 0) ||
    snapshot.draft.modules.some((range, index) => changed(range, index + 1));
}

export function createToFCalibration(request: ToFRangeRequest) {
  let snapshot: ToFCalibrationSnapshot = {
    status: "loading", saved: null, draft: null, saving: false, saveError: false,
  };
  let generation = 0;
  const listeners = new Set<() => void>();
  const update = (patch: Partial<ToFCalibrationSnapshot>) => {
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((listener) => listener());
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getSnapshot: () => snapshot,
    async load() {
      if (isToFCalibrationDirty(snapshot)) return;
      const current = ++generation;
      update({ status: "loading", saved: null, draft: null, saving: false, saveError: false });
      try {
        const ranges = await readToFRanges(request);
        if (generation !== current) return;
        update(ranges
          ? { status: "ready", saved: ranges, draft: ranges }
          : { status: "unsupported" });
      } catch {
        if (generation === current) update({ status: "error" });
      }
    },
    stop() {
      generation++;
      if (snapshot.saving) update({ saving: false });
    },
    change(module: number, field: "lower" | "upper", value: number) {
      if (!snapshot.draft || snapshot.saving) return;
      const current = rangeAt(snapshot.draft, module);
      if (!current?.tof) return;
      const next = { ...current, [field]: value };
      if (isToFRange(next)) update({ draft: replaceToFRange(snapshot.draft, module, next), saveError: false });
    },
    discard() {
      if (!snapshot.saving) update({ draft: snapshot.saved, saveError: false });
    },
    async save(): Promise<boolean> {
      if (!snapshot.draft || !snapshot.saved || snapshot.saving) return false;
      const current = generation;
      const draft = snapshot.draft;
      update({ saving: true, saveError: false });
      try {
        for (let module = 0; module <= draft.modules.length; module++) {
          if (current !== generation) return false;
          const next = rangeAt(draft, module);
          const saved = snapshot.saved && rangeAt(snapshot.saved, module);
          if (!next?.tof || !saved || (next.lower === saved.lower && next.upper === saved.upper)) continue;
          await saveToFRange(request, module, next.lower, next.upper);
          if (current !== generation) return false;
          if (snapshot.saved) update({ saved: replaceToFRange(snapshot.saved, module, next) });
        }
        return true;
      } catch {
        if (current === generation) update({ saveError: true });
        return false;
      } finally {
        if (current === generation) update({ saving: false });
      }
    },
  };
}
