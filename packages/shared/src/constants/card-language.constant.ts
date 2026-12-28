export const CARD_LANGUAGES = [
  "en",
  "de",
  "fr",
  "it",
  "es",
  "pt",
  "ja",
  "ko",
  "ru",
  "zhs",
  "zht",
] as const;

export const DEFAULT_CARD_LANGUAGE = "en";

export const CARD_LANGUAGE_TEXT_ALIASES: Readonly<Record<(typeof CARD_LANGUAGES)[number], readonly string[]>> = {
  en: ["english", "eng", "englisch", "anglais", "inglese", "ingles", "1"],
  fr: ["french", "fra", "fre", "francais", "franzosisch", "francese", "frances", "2"],
  de: ["german", "ger", "deu", "deutsch", "allemand", "tedesco", "aleman", "3"],
  es: ["spanish", "spa", "esp", "espanol", "spanisch", "espagnol", "spagnolo", "4"],
  it: ["italian", "ita", "italiano", "italienisch", "italien", "5"],
  zhs: [
    "chinese simplified",
    "simplified chinese",
    "chinese (simplified)",
    "s-chinese",
    "s chinese",
    "cs",
    "chs",
    "cn",
    "zh-cn",
    "zh-hans",
    "6",
  ],
  ja: ["japanese", "jp", "jpn", "japanisch", "japonais", "giapponese", "japones", "7"],
  pt: [
    "portuguese",
    "por",
    "portugues",
    "portugiesisch",
    "portugais",
    "portoghese",
    "pt-br",
    "pt-pt",
    "portuguese (brazil)",
    "8",
  ],
  ru: ["russian", "rus", "russisch", "russe", "russo", "ruso", "9"],
  ko: ["korean", "kr", "kor", "koreanisch", "coreen", "coreano", "10"],
  zht: [
    "chinese traditional",
    "traditional chinese",
    "chinese (traditional)",
    "t-chinese",
    "t chinese",
    "ct",
    "cht",
    "zh-tw",
    "zh-hant",
    "11",
  ],
};

export const CARD_LANGUAGE_BY_TEXT: ReadonlyMap<string, (typeof CARD_LANGUAGES)[number]> = new Map(
  Object.entries(CARD_LANGUAGE_TEXT_ALIASES).flatMap(([language, aliases]) =>
    aliases.map((alias) => [alias, language as (typeof CARD_LANGUAGES)[number]] as const),
  ),
);

export const CARD_SEARCH_ALL_LANGUAGES = "all";

export const MATCH_LANGUAGES_SUMMARY_MAX_CODES = 3;

export const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  de: "German",
  ja: "Japanese",
  fr: "French",
  es: "Spanish",
  it: "Italian",
  pt: "Portuguese",
  "pt-br": "Portuguese (Brazil)",
  "pt-pt": "Portuguese (Portugal)",
  ru: "Russian",
  "zh-tw": "Chinese (Traditional)",
  "zh-cn": "Chinese (Simplified)",
  ko: "Korean",
  nl: "Dutch",
  id: "Indonesian",
  th: "Thai",
  lo: "Lao",
  zht: "Chinese (Traditional)",
  zhs: "Chinese (Simplified)",
};
