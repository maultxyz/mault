import type { PlayPokemonStampTemplate } from "../interfaces/play-pokemon-stamp.interface";

export const PLAY_POKEMON_STAMP_GAME_KEYS: readonly string[] = ["pokemon"];

export const PLAY_POKEMON_STAMP_CARD_WIDTH_PX = 320;
export const PLAY_POKEMON_STAMP_CARD_HEIGHT_PX = 448;

export const PLAY_POKEMON_STAMP_FORM_FIELD = "playPokemonStamp";

export const PLAY_POKEMON_STAMP_TEMPLATE: PlayPokemonStampTemplate = {
  width: 0.18,
  height: 0.097,
  gridWidth: 12,
  gridHeight: 9,
  values: [
    100, 80, 116, 146, 167, 110, 109, 108, 107, 108, 108, 115,
    88, 138, 159, 144, 144, 114, 89, 89, 108, 112, 90, 107,
    111, 151, 147, 111, 119, 188, 116, 118, 221, 236, 130, 106,
    110, 115, 156, 194, 246, 250, 162, 126, 243, 248, 138, 107,
    107, 175, 247, 251, 253, 252, 246, 225, 241, 175, 96, 107,
    69, 33, 150, 203, 164, 105, 205, 252, 251, 188, 114, 115,
    68, 9, 10, 16, 11, 10, 141, 253, 252, 242, 181, 121,
    69, 9, 9, 9, 9, 10, 176, 253, 251, 173, 118, 108,
    96, 68, 67, 67, 69, 69, 162, 197, 197, 135, 109, 116,
  ],
  searchAreas: [
    { x: 0.66, y: 0.28, width: 0.34, height: 0.42 },
    { x: 0, y: 0.28, width: 0.34, height: 0.42 },
    { x: 0.62, y: 0.74, width: 0.38, height: 0.24 },
  ],
  searchScales: [0.88, 1, 1.12, 1.24],
  presentMinimumScore: 0.85,
  absentMaximumScore: 0.72,
};
