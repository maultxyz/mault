import { parseFirmwareLedStates } from "@/features/admin/lib/kit-led-states";
import { useFeederConfig } from "@/features/calibration/api/use-feeder-config";
import { useModuleCount } from "@/features/calibration/api/use-module-count";
import {
  dropCardAndFeedNext,
  feedFirstCard,
} from "@/features/calibration/lib/foil-lighting-stack";
import { useSerial } from "@/features/scanner/api/use-serial";
import {
  FOIL_LIGHTING_COMMAND_ATTEMPTS,
  FOIL_LIGHTING_COMMAND_TIMEOUT_MS,
  FOIL_LIGHTING_IDLE_RETRY_MS,
  FOIL_LIGHTING_IDLE_WAIT_MAX_MS,
} from "@/lib/constants/calibration";
import { delay } from "@/lib/delay";
import type {
  FoilLightingNextCardOutcome,
  FoilLightingSorter,
} from "@/lib/interfaces/calibration";
import {
  FEEDER_RESPONSE_TIMEOUT_MS,
  GET_LEDS_COMMAND,
  JAM_COMMAND_TIMEOUT_MS,
  feederTestBottomBinRoute,
  parseSerialReply,
  supportsSorterLeds,
  type FirmwareLedState,
  type FirmwareLedUpdate,
} from "@magic-vault/shared";
import { useCallback } from "react";

export function useFoilLightingSorter(): FoilLightingSorter {
  const {
    sendRequest,
    sendRoute,
    runWhenIdle,
    isConnected,
    isReady,
    firmwareVersion,
  } = useSerial();
  const moduleCount = useModuleCount();
  const { feederConfig } = useFeederConfig();

  const sendLedCommand = useCallback(
    async (command: object): Promise<string> => {
      for (let attempt = 1; ; attempt++) {
        const startedAtMs = performance.now();
        const result = await sendRequest(
          command,
          FOIL_LIGHTING_COMMAND_TIMEOUT_MS,
        );
        if (result.sent && result.line) return result.line;
        const failure = `${result.sent ? "no reply to" : "could not send"} ${JSON.stringify(command)}`;
        if (!result.sent || attempt >= FOIL_LIGHTING_COMMAND_ATTEMPTS) {
          throw new Error(`${failure} after ${attempt} attempts`);
        }
        console.warn(
          `[foil-lighting] ${failure} within ${Math.round(performance.now() - startedAtMs)} ms, sending it again (attempt ${attempt + 1})`,
        );
      }
    },
    [sendRequest],
  );

  const readLedStates = useCallback(async (): Promise<FirmwareLedState[][]> => {
    const line = await sendLedCommand(GET_LEDS_COMMAND);
    const ledStates = parseFirmwareLedStates(line);
    if (!ledStates) throw new Error(`unreadable LED states: ${line}`);
    return ledStates;
  }, [sendLedCommand]);

  const sendLedUpdate = useCallback(
    async (update: FirmwareLedUpdate) => {
      const command = { setLed: update };
      const line = await sendLedCommand(command);
      if (parseSerialReply(line)?.status !== "ok") {
        throw new Error(
          `LED command ${JSON.stringify(command)} refused: ${line}`,
        );
      }
    },
    [sendLedCommand],
  );

  const runWhileLinkIsReserved = useCallback(
    async <T,>(task: () => Promise<T>): Promise<T> => {
      const deadline = performance.now() + FOIL_LIGHTING_IDLE_WAIT_MAX_MS;
      for (;;) {
        const outcome = await runWhenIdle(async () => ({
          result: await task(),
        }));
        if (outcome) return outcome.result;
        if (performance.now() >= deadline) {
          throw new Error(
            `sorter stayed busy for ${FOIL_LIGHTING_IDLE_WAIT_MAX_MS} ms`,
          );
        }
        await delay(FOIL_LIGHTING_IDLE_RETRY_MS);
      }
    },
    [runWhenIdle],
  );

  const sendParsed = useCallback(
    async (command: object, timeoutMs: number) => {
      const { sent, line } = await sendRequest(command, timeoutMs);
      return sent ? parseSerialReply(line) : null;
    },
    [sendRequest],
  );
  const feedOnce = useCallback(
    () => sendParsed({ feeder: true }, FEEDER_RESPONSE_TIMEOUT_MS),
    [sendParsed],
  );

  const feedFirst = useCallback(
    (): Promise<FoilLightingNextCardOutcome> =>
      feedFirstCard({
        feedOnce,
        feedRetryCount: feederConfig.feedRetryCount,
      }).catch((): FoilLightingNextCardOutcome => "feedFailed"),
    [feedOnce, feederConfig.feedRetryCount],
  );

  const feedNext = useCallback(
    (): Promise<FoilLightingNextCardOutcome> =>
      dropCardAndFeedNext({
        routeCardToBottomBin: () =>
          sendRoute(feederTestBottomBinRoute(moduleCount), {
            requireLoadedCard: true,
          }),
        readSensors: () => sendParsed({ readIR: true }, JAM_COMMAND_TIMEOUT_MS),
        feedOnce,
        feedRetryCount: feederConfig.feedRetryCount,
      }).catch((): FoilLightingNextCardOutcome => "feedFailed"),
    [sendParsed, feedOnce, sendRoute, moduleCount, feederConfig.feedRetryCount],
  );

  return {
    isConnected,
    isReady,
    isFirmwareSupported: supportsSorterLeds(firmwareVersion),
    readLedStates,
    sendLedUpdate,
    runWhileLinkIsReserved,
    feedFirstCard: feedFirst,
    dropCardAndFeedNext: feedNext,
  };
}
