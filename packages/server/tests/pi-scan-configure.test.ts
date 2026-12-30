import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_CALIBRATION,
  DEFAULT_FEEDER_CALIBRATION,
  moduleSetConfigCommands,
  withSeq,
} from "@magic-vault/shared";
import { configurePiScanSorter } from "../src/lib/pi-scan/configure";

const configuration = {
  channelOffset: 4,
  moduleCalibrations: [1, 2].map((moduleNumber) => ({
    moduleNumber,
    calibration: { ...DEFAULT_CALIBRATION, pusherNeutral: 300 + moduleNumber },
  })),
  feederCalibration: { ...DEFAULT_FEEDER_CALIBRATION, speed: 399 },
};

test("host startup synchronizes saved layout, all actual modules, and feeder before any positioning or feeding", async () => {
  const commands: object[] = [];
  await configurePiScanSorter(async (command) => {
    commands.push(command);
    return { status: "ok" };
  }, configuration, "2.18.0");
  assert.deepEqual(commands, [
    { setChannelOffset: 4 },
    ...configuration.moduleCalibrations.flatMap((module) => {
      const { cardSettleDelay, ...rest } = module.calibration;
      return [
        { setConfig: { module: module.moduleNumber, ...rest } },
        { setConfig: { module: module.moduleNumber, cardSettleDelay } },
      ];
    }),
    { setFeederConfig: configuration.feederCalibration },
  ]);
  assert.ok(
    commands.every(
      (command) =>
        !("neutral" in command) &&
        !("feeder" in command) &&
        !("storeConfig" in command),
    ),
  );
});

test("host startup sends no invented module or feeder defaults when saved rows are absent", async () => {
  const commands: object[] = [];
  await configurePiScanSorter(
    async (command) => {
      commands.push(command);
      return { status: "ok" };
    },
    { channelOffset: 0, moduleCalibrations: [], feederCalibration: null },
    "2.18.0",
  );
  assert.deepEqual(commands, [{ setChannelOffset: 0 }]);
});

for (const failedAt of [0, 1, 2, 3]) {
  test(`unconfirmed configuration ${failedAt} stops startup before later commands`, async () => {
    let sent = 0;
    await assert.rejects(
      configurePiScanSorter(async () => {
        const current = sent++;
        return current === failedAt
          ? { error: "configuration rejected" }
          : { status: "ok" };
      }, configuration, "2.17.0"),
      /did not confirm/,
    );
    assert.equal(sent, failedAt + 1);
  });
}

test("card settle time goes in its own setConfig, and only to firmware that reads it", () => {
  const { cardSettleDelay, ...positionsAndTimings } = { ...DEFAULT_CALIBRATION, cardSettleDelay: 250 };
  const calibration = { ...positionsAndTimings, cardSettleDelay };
  assert.deepEqual(moduleSetConfigCommands(3, calibration, "2.17.0"), [
    { setConfig: { module: 3, ...positionsAndTimings } },
  ]);
  assert.deepEqual(moduleSetConfigCommands(3, calibration, "2.18.0"), [
    { setConfig: { module: 3, ...positionsAndTimings } },
    { setConfig: { module: 3, cardSettleDelay: 250 } },
  ]);
});

test("every setConfig line fits the 255-character firmware limit with the widest values", () => {
  const widest = Object.fromEntries(Object.keys(DEFAULT_CALIBRATION).map((key) => [key, 5000]));
  for (const command of moduleSetConfigCommands(10, widest, "2.18.0")) {
    const line = withSeq(JSON.stringify(command), 2_147_483_647).text;
    assert.ok(line.length <= 255, `${line.length}: ${line}`);
  }
});
