import { moduleSetConfigCommands, type ServoCalibration } from "@magic-vault/shared";
import { PI_SCAN_NEUTRAL_TIMEOUT_MS } from "../constants/pi-scan";
import type { PiScanSorterConfiguration } from "../interfaces/pi-scan";

function moduleCalibrationValues(calibration: ServoCalibration) {
  const {
    bottomClosed,
    bottomOpen,
    paddleClosed,
    paddleOpen,
    pusherLeft,
    pusherNeutral,
    pusherRight,
    pusherHoldDuration,
    paddleCloseDelay,
    paddleOpenDelay,
    cardSettleDelay,
  } = calibration;
  return {
    bottomClosed,
    bottomOpen,
    paddleClosed,
    paddleOpen,
    pusherLeft,
    pusherNeutral,
    pusherRight,
    pusherHoldDuration,
    paddleCloseDelay,
    paddleOpenDelay,
    cardSettleDelay,
  };
}

export async function configurePiScanSorter(
  command: (
    payload: object,
    timeoutMs: number,
  ) => Promise<Record<string, unknown>>,
  configuration: PiScanSorterConfiguration,
  firmwareVersion: string | null | undefined,
): Promise<void> {
  const checked = async (payload: object) => {
    const reply = await command(payload, PI_SCAN_NEUTRAL_TIMEOUT_MS);
    if (reply.status !== "ok" || reply.error)
      throw new Error(
        "The sorter did not confirm the saved calibration settings.",
      );
  };
  await checked({ setChannelOffset: configuration.channelOffset });
  for (const module of configuration.moduleCalibrations) {
    for (const command of moduleSetConfigCommands(
      module.moduleNumber,
      moduleCalibrationValues(module.calibration),
      firmwareVersion,
    )) {
      await checked(command);
    }
  }
  if (configuration.feederCalibration) {
    const {
      speed,
      duration,
      pulseDuration,
      pauseDuration,
      settleDuration,
      reverseSpeed,
      reverseDuration,
      feedRetryCount,
    } = configuration.feederCalibration;
    await checked({
      setFeederConfig: {
        speed,
        duration,
        pulseDuration,
        pauseDuration,
        settleDuration,
        reverseSpeed,
        reverseDuration,
        feedRetryCount,
      },
    });
  }
}
