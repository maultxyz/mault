import type { StampTemplate } from "../interfaces/card-stamps.interface";

export const FIRST_EDITION_STAMP = "1st Edition";

export const UNLIMITED_EDITION_STAMP = "Unlimited";

export const YUGIOH_EDITION_STAMPS = {
  firstEdition: FIRST_EDITION_STAMP,
  unlimited: UNLIMITED_EDITION_STAMP,
  limitedEdition: "Limited Edition",
} as const;

export const YUGIOH_EDITION_STAMP_OPTIONS: string[] = Object.values(YUGIOH_EDITION_STAMPS);

export const EDITION_STAMP_GAME_KEYS: readonly string[] = ["yugioh"];

export const STAMP_SEARCH_MARGIN = 0.02;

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
  minimumScore: 0.7,
};

export const STAMP_TEMPLATES: StampTemplate[] = [FIRST_EDITION_STAMP_TEMPLATE];
