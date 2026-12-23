import type {
  OcrRegion,
} from "../interfaces/ocr-region.interface";

const POKEMON_CARD_TYPE_HEADER_TEXTS = [
  "Trainer",
  "Item",
  "Supporter",
  "Stadium",
  "Pokémon Tool",
  "Pokémon Tool F",
  "Technical Machine",
  "Energy",
  "Basic Energy",
  "Special Energy",
];

export const PRINTED_LANGUAGE_CODES_BY_GAME_KEY: Record<
  string,
  Record<string, string>
> = {
  mtg: {
    EN: "en",
    SP: "es",
    FR: "fr",
    DE: "de",
    IT: "it",
    PT: "pt",
    JP: "ja",
    KR: "ko",
    RU: "ru",
    CS: "zhs",
    CT: "zht",
    PH: "ph",
  },
  pokemon: {
    EN: "en",
    FR: "fr",
    DE: "de",
    IT: "it",
    ES: "es",
    PT: "pt",
    NL: "nl",
  },
  lorcana: {
    EN: "en",
    DE: "de",
    FR: "fr",
    IT: "it",
    JA: "ja",
  },
};

function printedLanguageLinePattern(gameKey: string): string {
  const codes = Object.keys(PRINTED_LANGUAGE_CODES_BY_GAME_KEY[gameKey] ?? {});
  return String.raw`\b(?:${codes.join("|")})\b`;
}

const POKEMON_COLLECTOR_NUMBER_LINE_PATTERN = String.raw`\d\s*/\s*\d|[A-Z]{2,}\s*\d{2,}`;
const LORCANA_COLLECTOR_LINE_PATTERN = String.raw`\d\s*/\s*\d`;

export const OCR_REGIONS_BY_GAME_KEY: Record<string, OcrRegion[]> = {
  mtg: [
    {
      field: "name",
      x: 0.058,
      y: 0.047,
      width: 0.64,
      height: 0.058,
    },
    {
      field: "setLine",
      x: 0.063,
      y: 0.934,
      width: 0.427,
      height: 0.036,
      multiline: true,
    },
    {
      field: "number",
      x: 0.064,
      y: 0.934,
      width: 0.112,
      height: 0.018,
    },
    {
      field: "language",
      x: 0.063,
      y: 0.952,
      width: 0.2,
      height: 0.018,
      anchorLinePattern: printedLanguageLinePattern("mtg"),
    },
  ],
  pokemon: [
    {
      field: "name",
      x: 0.049,
      y: 0.027,
      width: 0.514,
      height: 0.07,
      ignoredLineTexts: POKEMON_CARD_TYPE_HEADER_TEXTS,
    },
    {
      field: "name",
      x: 0.05,
      y: 0.06,
      width: 0.607,
      height: 0.082,
      fallback: true,
      ignoredLineTexts: POKEMON_CARD_TYPE_HEADER_TEXTS,
    },
    {
      field: "number",
      x: 0.098,
      y: 0.949,
      width: 0.188,
      height: 0.017,
      anchorLinePattern: POKEMON_COLLECTOR_NUMBER_LINE_PATTERN,
    },
    {
      field: "number",
      x: 0.782,
      y: 0.947,
      width: 0.174,
      height: 0.033,
      fallback: true,
      anchorLinePattern: POKEMON_COLLECTOR_NUMBER_LINE_PATTERN,
    },
    {
      field: "language",
      x: 0.049,
      y: 0.947,
      width: 0.25,
      height: 0.02,
      anchorLinePattern: printedLanguageLinePattern("pokemon"),
    },
  ],
  pokemonjp: [
    {
      field: "number",
      x: 0.03,
      y: 0.935,
      width: 0.28,
      height: 0.035,
    },
    {
      field: "number",
      x: 0.782,
      y: 0.947,
      width: 0.174,
      height: 0.033,
      fallback: true,
    },
  ],
  yugioh: [
    {
      field: "name",
      x: 0.053,
      y: 0.058,
      width: 0.771,
      height: 0.047,
    },
    {
      field: "name",
      x: 0.076,
      y: 0.848,
      width: 0.842,
      height: 0.058,
      multiline: true,
      fallback: true,
    },
    {
      field: "setLine",
      x: 0.5,
      y: 0.705,
      width: 0.47,
      height: 0.07,
      multiline: true,
    },
    {
      field: "setLine",
      x: 0.03,
      y: 0.905,
      width: 0.28,
      height: 0.04,
      fallback: true,
    },
  ],
  lorcana: [
    {
      field: "name",
      x: 0.043,
      y: 0.548,
      width: 0.759,
      height: 0.083,
      multiline: true,
    },
    {
      field: "setLine",
      x: 0.039,
      y: 0.965,
      width: 0.182,
      height: 0.017,
    },
    {
      field: "number",
      x: 0.034,
      y: 0.964,
      width: 0.095,
      height: 0.018,
    },
    {
      field: "language",
      x: 0.034,
      y: 0.964,
      width: 0.25,
      height: 0.018,
      anchorLinePattern: printedLanguageLinePattern("lorcana"),
    },
    {
      field: "name",
      x: 0.505,
      y: 0.16,
      width: 0.11,
      height: 0.68,
      multiline: true,
      fallback: true,
      rotationDegrees: 270,
    },
    {
      field: "setLine",
      x: 0.936,
      y: 0.83,
      width: 0.042,
      height: 0.145,
      fallback: true,
      rotationDegrees: 270,
      anchorLinePattern: LORCANA_COLLECTOR_LINE_PATTERN,
    },
    {
      field: "language",
      x: 0.936,
      y: 0.83,
      width: 0.042,
      height: 0.145,
      fallback: true,
      rotationDegrees: 270,
      anchorLinePattern: printedLanguageLinePattern("lorcana"),
    },
  ],
  onepiece: [
    {
      field: "name",
      x: 0.128,
      y: 0.877,
      width: 0.699,
      height: 0.045,
    },
    {
      field: "setLine",
      x: 0.769,
      y: 0.93,
      width: 0.215,
      height: 0.039,
    },
  ],
  digimon: [
    {
      field: "name",
      x: 0.19,
      y: 0.783,
      width: 0.6,
      height: 0.06,
    },
    {
      field: "setLine",
      x: 0.8,
      y: 0.78,
      width: 0.19,
      height: 0.06,
    },
  ],
  elestrals: [
    {
      field: "name",
      x: 0.17,
      y: 0.045,
      width: 0.66,
      height: 0.125,
      multiline: true,
    },
    {
      field: "setLine",
      x: 0.7,
      y: 0.92,
      width: 0.24,
      height: 0.045,
    },
  ],
  unionarena: [
    {
      field: "name",
      x: 0.2,
      y: 0.045,
      width: 0.66,
      height: 0.075,
    },
    {
      field: "setLine",
      x: 0,
      y: 0.96,
      width: 0.3,
      height: 0.035,
    },
  ],
  weissschwarz: [
    {
      field: "name",
      x: 0.34,
      y: 0.882,
      width: 0.52,
      height: 0.052,
    },
    {
      field: "setLine",
      x: 0.085,
      y: 0.876,
      width: 0.255,
      height: 0.036,
    },
  ],
  gundam: [
    {
      field: "name",
      x: 0.084,
      y: 0.6,
      width: 0.803,
      height: 0.227,
      multiline: true,
    },
    {
      field: "setLine",
      x: 0.775,
      y: 0.016,
      width: 0.224,
      height: 0.025,
    },
    {
      field: "number",
      x: 0.771,
      y: 0.019,
      width: 0.204,
      height: 0.022,
    },
  ],
  riftbound: [
    {
      field: "name",
      x: 0.113,
      y: 0.567,
      width: 0.611,
      height: 0.058,
    },
    {
      field: "setLine",
      x: 0.052,
      y: 0.961,
      width: 0.3,
      height: 0.015,
    },
    {
      field: "number",
      x: 0.122,
      y: 0.961,
      width: 0.1,
      height: 0.015,
    },
  ],
  swu: [
    {
      field: "name",
      x: 0.265,
      y: 0.069,
      width: 0.566,
      height: 0.068,
      multiline: true,
    },
    {
      field: "setLine",
      x: 0.737,
      y: 0.948,
      width: 0.205,
      height: 0.027,
    },
    {
      field: "number",
      x: 0.867,
      y: 0.951,
      width: 0.077,
      height: 0.015,
    },
  ],
  fab: [
    {
      field: "name",
      x: 0.218,
      y: 0.063,
      width: 0.607,
      height: 0.05,
    },
    {
      field: "setLine",
      x: 0.064,
      y: 0.948,
      width: 0.676,
      height: 0.02,
    },
    {
      field: "number",
      x: 0.155,
      y: 0.953,
      width: 0.067,
      height: 0.011,
    },
    {
      field: "number",
      x: 0.254,
      y: 0.949,
      width: 0.128,
      height: 0.014,
      fallback: true,
    },
  ],
};

export const DISTANCE_THRESHOLD = 0.4;
export const CLOSE_MATCH_DELTA = 0.05;

export const UNCONFIRMED_TEXT_MATCH_MAX_DISTANCE_GAP = 0.1;
export const CONFIDENT_IMAGE_PRINTING_MIN_CONFIDENCE = 0.9;

export const OCR_FIXED_REGION_PADDING_OF_CARD_WIDTH = 0.05;
