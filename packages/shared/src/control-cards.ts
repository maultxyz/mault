import { isCardCondition } from "./card-condition";
import {
  CONTROL_CARD_ANY_SET,
  CONTROL_CARD_ARTWORKS,
  CONTROL_CARD_BLANK_FRAME_PATHS,
  CONTROL_CARD_FRAMES_BY_ACTION,
  CONTROL_CARD_NOT_FOIL,
  CONTROL_CARD_UNCHANGED,
} from "./constants/control-cards.constant";
import type {
  ControlCardIllustratedFace,
  ControlCardToggleValue,
  ControlCardTranslate,
} from "./interfaces/control-cards.interface";
import type { ScannerControlCommand, ScannerControlCommandAction } from "./interfaces/scanner-control-code.interface";
import { encodeScannerControlCode } from "./scanner-control-code";
import type { ControlCardFormValues } from "./schemas/control-cards.schema";

function toToggle(value: ControlCardToggleValue): boolean | undefined {
  if (value === CONTROL_CARD_UNCHANGED) return undefined;
  return value === "on";
}

function toChangedGuid(value: string): string | undefined {
  return value === CONTROL_CARD_UNCHANGED ? undefined : value;
}

function toClearableValue(
  value: string,
  clearValue: string,
): string | null | undefined {
  if (value === CONTROL_CARD_UNCHANGED) return undefined;
  return value === clearValue ? null : value;
}

export function toScannerControlCommand(
  values: ControlCardFormValues,
): ScannerControlCommand {
  return {
    collectionGuid: toChangedGuid(values.collectionGuid),
    presetGuid: toChangedGuid(values.presetGuid),
    forcedFoilType: toClearableValue(values.forcedFoilType, CONTROL_CARD_NOT_FOIL),
    forcedSetCode: toClearableValue(values.forcedSetCode, CONTROL_CARD_ANY_SET),
    condition: isCardCondition(values.condition) ? values.condition : undefined,
    pauseScanner: values.pauseScanner || undefined,
    autoFeed: toToggle(values.autoFeed),
    allowDuplicates: toToggle(values.allowDuplicates),
    endBatch: values.endBatch || undefined,
  };
}

export function pickControlCardIllustration(
  command: ScannerControlCommand,
  actions: ScannerControlCommandAction[],
  label: string,
  translate: ControlCardTranslate,
): ControlCardIllustratedFace {
  const encodedCommand = encodeScannerControlCode(command);
  const matchingArtwork = CONTROL_CARD_ARTWORKS.find(
    (artwork) => encodeScannerControlCode(artwork.command) === encodedCommand,
  );
  if (matchingArtwork) {
    return { kind: "artwork", imagePath: matchingArtwork.imagePath };
  }
  const [leadAction] = actions;
  if (!leadAction) {
    throw new Error("A control card needs at least one action");
  }
  const frame = CONTROL_CARD_FRAMES_BY_ACTION[leadAction.key];
  return {
    kind: "frame",
    imagePath: CONTROL_CARD_BLANK_FRAME_PATHS[frame.color],
    text: {
      name:
        label ||
        translate(`illustrated.names.${leadAction.key}`, leadAction.values),
      typeLine: translate(`illustrated.typeLines.${frame.typeLine}`),
      rulesParagraphs: actions.map((action) =>
        translate(`illustrated.rules.${action.key}`, action.values),
      ),
    },
  };
}
