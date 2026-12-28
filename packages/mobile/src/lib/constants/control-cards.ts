import type { ControlCardFormValues } from "@magic-vault/shared";
import type { ControlCardOptionFieldName } from "@/lib/interfaces/control-cards";

export const CONTROL_CARDS_ROUTE = "/control-cards";
export const CONTROL_CARDS_FILE_NAME = "control-cards.pdf";
export const CONTROL_CARD_OPTION_FIELDS: ControlCardOptionFieldName[] = [
  "collectionGuid",
  "presetGuid",
  "forcedFoilType",
  "forcedSetCode",
  "condition",
  "autoFeed",
  "allowDuplicates",
];
export const CONTROL_CARD_OPTION_FIELD_LABEL_KEYS: Record<ControlCardOptionFieldName, string> = {
  collectionGuid: "controlCards.form.collection",
  presetGuid: "controlCards.form.preset",
  forcedFoilType: "controlCards.form.foil",
  forcedSetCode: "controlCards.form.set",
  condition: "controlCards.form.condition",
  autoFeed: "controlCards.form.autoFeed",
  allowDuplicates: "controlCards.form.allowDuplicates",
};
export const CONTROL_CARD_GAME_FIELDS: (keyof ControlCardFormValues)[] = ["presetGuid", "forcedFoilType", "forcedSetCode"];
export const CONTROL_CARD_MAX_VISIBLE_SETS = 60;
export const CONTROL_CARD_AVERAGE_CHARACTER_WIDTH = 0.54;
