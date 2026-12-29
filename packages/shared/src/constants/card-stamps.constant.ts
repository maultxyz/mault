import type { CardFrame, StampTemplate } from "../interfaces/card-stamps.interface";
import { YUGIOH_EDITION_TEMPLATES } from "./yugioh-edition-templates.constant";
import { FIRST_EDITION_STAMP } from "./yugioh-editions.constant";

export const DEFAULT_STAMP_GAME_KEY = "pokemon";

export const EDITION_STAMP_GAME_KEYS: readonly string[] = ["yugioh"];

export const STAMP_SEARCH_MARGIN = 0.02;

export const WHOLE_IMAGE_CARD_FRAME: CardFrame = { x: 0, y: 0, width: 1, height: 1 };

const FIRST_EDITION_STAMP_TEMPLATE: StampTemplate = {
  stamp: FIRST_EDITION_STAMP,
  gameKey: "pokemon",
  key: "firstEditionStamp",
  region: {
    x: 0.04,
    y: 0.52,
    width: 0.085,
    height: 0.06,
    gridWidth: 17,
    gridHeight: 12,
  },
  values: [
    245, 246, 245, 244, 244, 245, 243, 240, 231, 241, 255, 233, 220, 223, 225, 232, 235,
    243, 243, 242, 241, 243, 244, 243, 241, 233, 228, 209, 191, 173, 161, 152, 146, 138,
    244, 245, 244, 246, 238, 226, 197, 168, 179, 197, 191, 190, 169, 151, 138, 123, 114,
    247, 246, 243, 235, 195, 157, 145, 125, 122, 122, 145, 168, 177, 176, 168, 161, 151,
    244, 222, 157, 117, 124, 131, 124, 132, 120, 114, 116, 80, 101, 150, 189, 192, 182,
    246, 224, 176, 103, 83, 85, 66, 60, 58, 57, 82, 83, 116, 163, 189, 213, 210,
    217, 161, 149, 145, 91, 20, 48, 92, 87, 27, 18, 82, 73, 65, 121, 194, 222,
    211, 148, 103, 100, 64, 0, 20, 76, 82, 29, 2, 57, 93, 108, 136, 193, 222,
    243, 241, 238, 214, 144, 28, 32, 85, 89, 36, 36, 137, 217, 235, 234, 229, 228,
    245, 239, 234, 234, 208, 132, 69, 46, 52, 74, 152, 206, 239, 241, 237, 228, 230,
    239, 238, 243, 241, 236, 226, 216, 204, 199, 212, 229, 237, 243, 221, 214, 212, 215,
    234, 238, 240, 237, 235, 238, 236, 237, 236, 235, 236, 239, 237, 215, 211, 217, 207,
  ],
  minimumScore: 0.68,
  hasYellowBorder: true,
};

const FIRST_EDITION_SYMBOL_GRID = {
  width: 0.08,
  height: 0.05,
  gridWidth: 16,
  gridHeight: 10,
};

const FIRST_EDITION_SYMBOL_MINIMUM_SCORE = 0.8;

const FIRST_EDITION_ENERGY_MINIMUM_SCORE = 0.78;

const FIRST_EDITION_SYMBOL_VALUES: readonly number[] = [
  241, 241, 241, 238, 236, 236, 234, 235, 237, 239, 240, 241, 242, 243, 242, 242,
  242, 240, 233, 220, 202, 189, 166, 176, 204, 216, 234, 241, 243, 244, 244, 245,
  224, 205, 188, 169, 134, 142, 121, 122, 135, 139, 172, 192, 228, 243, 245, 245,
  202, 141, 93, 97, 104, 92, 94, 93, 97, 105, 97, 116, 188, 235, 243, 244,
  198, 167, 116, 71, 63, 50, 58, 51, 36, 63, 85, 108, 154, 196, 231, 242,
  113, 100, 95, 63, 16, 18, 74, 79, 2, 8, 59, 73, 72, 126, 206, 240,
  161, 132, 110, 63, 0, 8, 65, 79, 3, 10, 75, 134, 145, 175, 218, 241,
  235, 230, 212, 137, 34, 17, 65, 87, 34, 56, 139, 218, 234, 238, 241, 243,
  240, 240, 237, 211, 141, 84, 77, 94, 107, 151, 210, 238, 241, 242, 242, 242,
  236, 236, 236, 234, 228, 212, 195, 193, 209, 227, 235, 237, 237, 238, 237, 238,
];

const FIRST_EDITION_SYMBOL_BELOW_ART_TEMPLATE: StampTemplate = {
  stamp: FIRST_EDITION_STAMP,
  gameKey: "pokemon",
  key: "firstEditionStamp",
  region: { x: 0.032, y: 0.531, ...FIRST_EDITION_SYMBOL_GRID },
  values: FIRST_EDITION_SYMBOL_VALUES,
  minimumScore: FIRST_EDITION_SYMBOL_MINIMUM_SCORE,
  hasYellowBorder: true,
};

const FIRST_EDITION_SYMBOL_BELOW_SHORT_ART_TEMPLATE: StampTemplate = {
  ...FIRST_EDITION_SYMBOL_BELOW_ART_TEMPLATE,
  region: { x: 0.032, y: 0.449, ...FIRST_EDITION_SYMBOL_GRID },
};

const FIRST_EDITION_TRAINER_STAMP_TEMPLATE: StampTemplate = {
  stamp: FIRST_EDITION_STAMP,
  gameKey: "pokemon",
  key: "firstEditionTrainerStamp",
  region: { x: 0.17, y: 0.886, ...FIRST_EDITION_SYMBOL_GRID },
  values: FIRST_EDITION_SYMBOL_VALUES,
  minimumScore: FIRST_EDITION_SYMBOL_MINIMUM_SCORE,
  hasYellowBorder: true,
};

const FIRST_EDITION_ENERGY_STAMP_TEMPLATE: StampTemplate = {
  stamp: FIRST_EDITION_STAMP,
  gameKey: "pokemon",
  key: "firstEditionEnergyStamp",
  region: { x: 0.842, y: 0.062, ...FIRST_EDITION_SYMBOL_GRID },
  values: FIRST_EDITION_SYMBOL_VALUES,
  minimumScore: FIRST_EDITION_ENERGY_MINIMUM_SCORE,
  hasYellowBorder: true,
  isOnlyOnCardsWithoutHp: true,
};

export const STAMP_TEMPLATES: StampTemplate[] = [
  FIRST_EDITION_STAMP_TEMPLATE,
  FIRST_EDITION_SYMBOL_BELOW_ART_TEMPLATE,
  FIRST_EDITION_SYMBOL_BELOW_SHORT_ART_TEMPLATE,
  FIRST_EDITION_TRAINER_STAMP_TEMPLATE,
  FIRST_EDITION_ENERGY_STAMP_TEMPLATE,
  ...YUGIOH_EDITION_TEMPLATES,
];
