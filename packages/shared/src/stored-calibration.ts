import { isFirmwareFeatureSupported } from "./constants/firmware.constant";
import { DEFAULT_CALIBRATION } from "./constants/module-configs.constant";
import {
  FEEDER_CALIBRATION_FIELDS,
  SERVO_CALIBRATION_FIELDS,
  STORED_SERVO_CALIBRATION_OPTIONAL_FIELDS,
} from "./constants/stored-calibration.constant";
import type {
  FeederCalibration,
  ModuleConfig,
  ServoCalibration,
} from "./interfaces/module-configs.interface";
import type {
  CalibrationDifference,
  DeviceCalibration,
  StoredCalibration,
  StoredCalibrationRead,
  StoredCalibrationRequest,
} from "./interfaces/stored-calibration.interface";

function pickNumbers<K extends string>(
  source: unknown,
  fields: K[],
): Record<K, number> | null {
  if (!source || typeof source !== "object") return null;
  const record = source as Record<string, unknown>;
  const picked = {} as Record<K, number>;
  for (const field of fields) {
    const value = record[field];
    if (typeof value !== "number") return null;
    picked[field] = value;
  }
  return picked;
}

export function moduleSetConfigCommands(
  module: number,
  calibration: Partial<ServoCalibration>,
  firmwareVersion: string | null | undefined,
): object[] {
  const { cardSettleDelay, ...positionsAndTimings } = calibration;
  const commands: object[] = [{ setConfig: { module, ...positionsAndTimings } }];
  if (
    cardSettleDelay !== undefined &&
    isFirmwareFeatureSupported(firmwareVersion, "cardSettleDelay")
  ) {
    commands.push({ setConfig: { module, cardSettleDelay } });
  }
  return commands;
}

export function parseStoredModule(reply: unknown): ServoCalibration | null {
  if (!reply || typeof reply !== "object") return null;
  const withDefaults = { ...(reply as Record<string, unknown>) };
  for (const field of STORED_SERVO_CALIBRATION_OPTIONAL_FIELDS) {
    if (typeof withDefaults[field] !== "number") {
      withDefaults[field] = DEFAULT_CALIBRATION[field];
    }
  }
  return pickNumbers(withDefaults, SERVO_CALIBRATION_FIELDS);
}

export function parseStoredFeeder(reply: unknown): FeederCalibration | null {
  if (!reply || typeof reply !== "object") return null;
  return pickNumbers(
    (reply as Record<string, unknown>).feeder,
    FEEDER_CALIBRATION_FIELDS,
  );
}

export async function readStoredCalibration(
  request: StoredCalibrationRequest,
  moduleCount: number,
): Promise<StoredCalibrationRead> {
  const summary = await request({ getStoredConfig: true });
  if (typeof summary?.stored !== "boolean") return { status: "unsupported" };
  if (!summary.stored) return { status: "empty" };
  const storedCount = Math.min(moduleCount, Number(summary.modules) || 0);
  const modules: ModuleConfig[] = [];
  for (let moduleNumber = 1; moduleNumber <= storedCount; moduleNumber++) {
    const calibration = parseStoredModule(
      await request({ getStoredConfig: moduleNumber }),
    );
    if (!calibration) return { status: "empty" };
    modules.push({ moduleNumber, calibration });
  }
  const feeder = parseStoredFeeder(await request({ getStoredConfig: "feeder" }));
  if (!feeder) return { status: "empty" };
  return {
    status: "stored",
    calibration: {
      channelOffset: Number(summary.channelOffset),
      dirty: summary.dirty === true,
      modules,
      feeder,
    },
  };
}

function moduleCalibration(
  modules: ModuleConfig[],
  moduleNumber: number,
): ServoCalibration | undefined {
  return modules.find((c) => c.moduleNumber === moduleNumber)?.calibration;
}

export function diffCalibration(
  app: DeviceCalibration,
  stored: StoredCalibration,
  moduleCount: number,
): CalibrationDifference[] {
  const differences: CalibrationDifference[] = [];
  for (let moduleNumber = 1; moduleNumber <= moduleCount; moduleNumber++) {
    const device = moduleCalibration(stored.modules, moduleNumber);
    if (!device) continue;
    const saved =
      moduleCalibration(app.modules, moduleNumber) ?? DEFAULT_CALIBRATION;
    for (const field of SERVO_CALIBRATION_FIELDS) {
      if (saved[field] === device[field]) continue;
      differences.push({
        moduleNumber,
        field,
        appValue: saved[field],
        deviceValue: device[field],
      });
    }
  }
  for (const field of FEEDER_CALIBRATION_FIELDS) {
    if (app.feeder[field] === stored.feeder[field]) continue;
    differences.push({
      moduleNumber: null,
      field,
      appValue: app.feeder[field],
      deviceValue: stored.feeder[field],
    });
  }
  return differences;
}

export function isStoredCalibrationInSync(
  differences: CalibrationDifference[],
  stored: StoredCalibration,
  channelOffset: number,
): boolean {
  return (
    differences.length === 0 &&
    !stored.dirty &&
    stored.channelOffset === channelOffset
  );
}

export function mergeCalibrationChanges(
  base: Partial<DeviceCalibration>,
  next: Partial<DeviceCalibration>,
): Partial<DeviceCalibration> {
  const modules = new Map(
    (base.modules ?? []).map((c) => [c.moduleNumber, c]),
  );
  for (const config of next.modules ?? []) {
    modules.set(config.moduleNumber, config);
  }
  return {
    ...(modules.size > 0
      ? {
          modules: [...modules.values()].sort(
            (a, b) => a.moduleNumber - b.moduleNumber,
          ),
        }
      : {}),
    ...((next.feeder ?? base.feeder)
      ? { feeder: next.feeder ?? base.feeder }
      : {}),
  };
}

export function adoptStoredModules(
  modules: ModuleConfig[],
  stored: StoredCalibration,
  moduleNumbers: number[],
): ModuleConfig[] {
  const adopted = moduleNumbers.flatMap((moduleNumber) => {
    const calibration = moduleCalibration(stored.modules, moduleNumber);
    return calibration ? [{ moduleNumber, calibration }] : [];
  });
  const kept = modules.filter(
    (c) => !adopted.some((a) => a.moduleNumber === c.moduleNumber),
  );
  return [...kept, ...adopted].sort((a, b) => a.moduleNumber - b.moduleNumber);
}

export function adoptedModuleNumbers(
  differences: CalibrationDifference[],
): number[] {
  return [
    ...new Set(
      differences.flatMap((d) =>
        d.moduleNumber === null ? [] : [d.moduleNumber],
      ),
    ),
  ];
}

export function differencesTouchFeeder(
  differences: CalibrationDifference[],
): boolean {
  return differences.some((d) => d.moduleNumber === null);
}

export function groupDifferences(
  differences: CalibrationDifference[],
): [number | null, CalibrationDifference[]][] {
  const groups = new Map<number | null, CalibrationDifference[]>();
  for (const difference of differences) {
    const group = groups.get(difference.moduleNumber) ?? [];
    group.push(difference);
    groups.set(difference.moduleNumber, group);
  }
  return [...groups.entries()];
}
