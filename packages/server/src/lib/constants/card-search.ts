export const CARD_API_USER_AGENT =
  process.env.CARD_API_USER_AGENT || "Mault-SelfHosted/1.0";

export const CARD_API_HEADERS: Record<string, string> = {
  "User-Agent": CARD_API_USER_AGENT,
  Accept: "application/json",
};

export const MATCH_CONFIDENCE_TEMPERATURE = 0.05;

export const DUPLICATE_PRINTING_MAX_DISTANCE = 0.02;

export const SCRYFALL_LIST_SET_CODES = ["plst", "ulst"];

export const SCRYFALL_LIST_COLLECTOR_NUMBER_PATTERN = /^([a-z0-9]+)-(.+)$/i;

export const SCRYFALL_KEYS_UNUSED_BY_PRICING = [
  "prices",
  "all_parts",
  "related_uris",
  "legalities",
  "purchase_uris",
  "image_uris",
  "oracle_text",
  "printed_text",
  "flavor_text",
  "preview",
  "prints_search_uri",
  "rulings_uri",
  "set_search_uri",
  "uri",
  "set_uri",
  "scryfall_set_uri",
  "scryfall_uri",
  "artist_ids",
];

export const SCRYFALL_FACE_KEYS_UNUSED_BY_PRICING = [
  "image_uris",
  "oracle_text",
  "printed_text",
  "flavor_text",
];

export const SCRYFALL_ETCHED_FINISH = "etched";

export const SCRYFALL_TCGPLAYER_NAME_TAG_PATTERN = /\s*\(([^()]*)\)$/;
export const SCRYFALL_TCGPLAYER_ETCHED_TAG = "Foil Etched";
export const SCRYFALL_TCGPLAYER_FOIL_TAG_PATTERN = /^(.+) Foil$/;
export const SCRYFALL_TCGPLAYER_FOIL_SUBTYPES = ["Foil"];
export const SCRYFALL_TCGPLAYER_NON_FOIL_SUBTYPES = ["Normal"];

export const SCRYFALL_FOIL_TYPES_BY_TCGPLAYER_VARIANT: Record<string, string> = {
  Foil: "Traditional",
};

export const SCRYFALL_FOIL_TYPES_BY_FINISH: Record<string, string> = {
  foil: "Traditional",
  etched: "Etched",
};

export const SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE: Record<string, string> = {
  surgefoil: "Surge",
  galaxyfoil: "Galaxy",
  silverfoil: "Silverscreen",
  ripplefoil: "Ripple",
  rainbowfoil: "Rainbow",
  doublerainbow: "Double Rainbow",
  halofoil: "Halo",
  textured: "Textured",
  stepandcompleat: "Step-And-Compleat",
  fracturefoil: "Fracture",
  raisedfoil: "Raised",
  manafoil: "Mana",
  gilded: "Gilded",
  confettifoil: "Confetti",
  neonink: "Neon Ink",
  oilslick: "Oil Slick",
  invisibleink: "Invisible Ink",
  chocobotrackfoil: "Chocobo Track",
  facetfoil: "Facet",
  dazzlefoil: "Dazzle",
  dragonscalefoil: "Dragon Scale",
  cosmicfoil: "Cosmic",
  singularityfoil: "Singularity",
  firstplacefoil: "First Place",
};

export const SCRYFALL_KNOWN_FOIL_TYPES = [
  ...Object.values(SCRYFALL_FOIL_TYPES_BY_FINISH),
  ...Object.values(SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE),
];

export const SCRYFALL_FOIL_PROMO_TYPES = Object.keys(SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE);

export const SCRYFALL_FOIL_TYPE_ALIASES: Record<string, string> = {
  silverscreen: "silverfoil",
};

export const STORED_SEARCH_LIMIT = 60;

export const COLLECTOR_NUMBER_BACKFILL_BATCH_SIZE = 1000;

export const PRINTED_TOTAL_NUMBER_PATTERN = /^#?([a-z0-9-]+)\/\d+$/i;
export const SET_AND_NUMBER_PATTERN = /^([a-z0-9]+)[\s#/-]+#?([a-z0-9]+)$/i;
export const SINGLE_TOKEN_PATTERN = /^#?([a-z0-9-]+)$/i;
export const NAME_AND_NUMBER_PATTERN =
  /^(.*\S)\s+#?([a-z0-9-]*\d[a-z0-9-]*)(?:\/\d+)?$/i;

export const NETDECK_IMAGE_GAMES = new Set(["cyberpunk"]);
export const NETDECK_SLUG_PATTERN = /^[a-z0-9-]+$/;
export const NETDECK_IMAGE_URL_REFRESH_MARGIN_MS = 10 * 60 * 1000;
export const NETDECK_IMAGE_URL_FALLBACK_TTL_MS = 60 * 60 * 1000;
export const CYBERPUNK_TCGPLAYER_CATEGORY_ID = 92;

export const POKEMON_JAPAN_TCGPLAYER_CATEGORY_ID = 85;
export const POKEMON_JAPAN_CARDMARKET_GAME_ID = 6;
export const POKEMON_JAPAN_LANGUAGES = ["ja"];
export const POKEMON_JAPAN_EXT_KEYS = {
  stage: ["stage", "Stage"],
  energyTypes: ["cardType", "Card Type"],
  hitPoints: ["hp", "HP"],
  retreatCost: ["retreatCost", "Retreat Cost"],
  description: ["description", "Description"],
  attacks: [
    ["attack1", "Attack 1"],
    ["attack2", "Attack 2"],
    ["attack3", "Attack 3"],
    ["attack4", "Attack 4"],
  ],
  artist: ["Artist", "artist"],
} as const;
export const POKEMON_JAPAN_RARITY_NONE = "None";

export const DIGIMON_TCGPLAYER_CATEGORY_ID = 63;
export const MTG_CARDMARKET_GAME_ID = 1;
export const DIGIMON_CARDMARKET_GAME_ID = 17;
export const DIGIMON_LANGUAGES = ["en"];
export const DIGIMON_EXT_KEYS = {
  cardType: ["cardType", "Card Type"],
  colors: ["color", "Color"],
  level: ["levelLv", "Level"],
  form: ["digimonForm", "Form"],
  attribute: ["digimonAttribute", "Attribute"],
  traits: ["digimonType", "Type"],
  dp: ["digimonPowerDp", "DP"],
  playCost: ["playCost", "Play Cost"],
  effects: [
    ["description", "Description"],
    ["inheritedEffect", "Inherited Effect"],
    ["securityEffect", "Security Effect"],
  ],
} as const;
export const DIGIMON_PRODUCT_NUMBER_TAG_PATTERN =
  /\s+-\s+[A-Z]+\d*-\d+[A-Z]?(?=\s*(?:[([]|$))/;
export const DIGIMON_PRODUCT_VARIANT_TAG_PATTERN =
  /\s*(?:\((?!X Antibody\))[^)]*\)|\[[^\]]*\])/g;
export const DIGIMON_RARE_PRINTING_NAME_PATTERN =
  "\\s-\\s[A-Z]+[0-9]*-[0-9]+|\\[|\\((?!X Antibody\\)|Alternate Art\\))";
export const DIGIMON_RARITY_NONE = "None";
export const DIGIMON_SET_ABBREVIATION_PATTERN = /^([A-Z]+)-0*(\d+)(_[A-Z]+)?$/;

export const ELESTRALS_TCGPLAYER_CATEGORY_ID = 83;
export const ELESTRALS_LANGUAGES = ["en"];
export const ELESTRALS_EXT_KEYS = {
  cardType: ["CardType", "cardType", "Card Type"],
  elementType: ["ElementType", "elementType", "Element Type"],
  subclass: ["Subclass", "subclass"],
  runeType: ["RuneType", "runeType"],
  attack: ["Attack", "attack"],
  defense: ["Defense", "defense"],
  description: ["Description", "description"],
  artist: ["Artist", "artist"],
} as const;
export const ELESTRALS_PRODUCT_VARIANT_TAG_PATTERN = /\s*(?:\([^)]*\)|\[[^\]]*\])/g;
export const ELESTRALS_COLLECTOR_NUMBER_SET_PATTERN = /^([A-Z]+\d*)-[A-Z]*\d+/;
export const ELESTRALS_RARE_PRINTING_NAME_PATTERN =
  "\\((?:Serialized|Seralized|Box Topper|Holo|Reverse Holo|Metal Card|[^)]*Stamp(?:ed)?|TOP \\d+|1ST|2ND|3RD|\\d+(?:st|nd|rd|th) Place|Champion)\\)";
export const ELESTRALS_RARITY_NAMES: Record<string, string> = {
  C: "Common",
  UC: "Uncommon",
  R: "Rare",
  SR: "Stellar Rare",
};
export const ELESTRALS_SUBCLASS_SEPARATOR_PATTERN = /\s*;\s*/g;

export const UNION_ARENA_TCGPLAYER_CATEGORY_ID = 81;
export const UNION_ARENA_LANGUAGES = ["en"];
export const UNION_ARENA_EXT_KEYS = {
  cardType: ["CardType", "cardType", "Card Type"],
  seriesName: ["SeriesName", "seriesName", "Series Name"],
  affinities: ["Affinities", "affinities"],
  activationEnergy: ["ActivationEnergy", "activationEnergy", "Activation Energy"],
  requiredEnergy: ["RequiredEnergy", "requiredEnergy", "Required Energy"],
  battlePoints: ["BattlePointBP", "battlePointBp", "Battle Point (BP)"],
  description: ["Description", "description"],
  trigger: ["Trigger", "trigger"],
} as const;
const UNION_ARENA_EVENT_TAG_ALTERNATIVES =
  "Box Topper[^)]*|[^)]*Winner|Judge(?: Pack)?|Serial(?:ized| Numbered)|Gold(?: Foil)?|Silver(?: Foil)?|Regionals[^)]*|Release Event[^)]*|Super Pre-Release[^)]*|[^)]*Finals|Second Place|Third Place|[^)]*Promotion Pack[^)]*|[^)]*Promo|Anime Expo[^)]*|Anime NYC[^)]*|[^)]*Comic Con[^)]*|BANDAI Card Games Fest[^)]*|Round1[^)]*";
export const UNION_ARENA_RARE_PRINTING_NAME_PATTERN = String.raw`\((?:${UNION_ARENA_EVENT_TAG_ALTERNATIVES})\)`;
export const UNION_ARENA_PRODUCT_VARIANT_TAG_PATTERN = new RegExp(
  String.raw`\s*(?:\((?:\d+|AP\d+\*?|(?:Pc)?(?:C|U|R|SR|UR)\*{0,3}|P-\d+|\d+-\d+|Tentative Name|${UNION_ARENA_EVENT_TAG_ALTERNATIVES})\)|\[[^\]]*\])`,
  "g",
);
export const UNION_ARENA_COLLECTOR_NUMBER_SET_PATTERN = /^([A-Z0-9]+)\//;
export const UNION_ARENA_RARITY_ABBREVIATION_PATTERN = /^(Pc)?(C|U|R|SR|AP)(\*{0,3})$/;
export const UNION_ARENA_RARITY_NAMES: Record<string, string> = {
  C: "Common",
  U: "Uncommon",
  R: "Rare",
  SR: "Super Rare",
  AP: "Action Point",
};
export const UNION_ARENA_PRECIOUS_RARITY_PREFIX = "Precious ";
export const UNION_ARENA_RARITY_NONE = "None";
export const UNION_ARENA_LIST_SEPARATOR_PATTERN = /\s*;\s*/g;

export const WEISS_SCHWARZ_TCGPLAYER_CATEGORY_ID = 20;
export const WEISS_SCHWARZ_LANGUAGES = ["en"];
export const WEISS_SCHWARZ_EXT_KEYS = {
  cardType: ["CardType", "cardType", "Card Type"],
  traits: ["Trait / Trait 2"],
  firstTrait: ["Trait", "trait1"],
  secondTrait: ["Trait 2", "trait2"],
  color: ["Color", "color"],
  level: ["Level", "level"],
  power: ["Power", "power"],
  text: ["CardText", "description", "Description"],
} as const;
const WEISS_SCHWARZ_SAME_ART_TAG_ALTERNATIVES =
  "[^)]*[Ff]oil|[^)]*Stamp(?:ed)?|[^)]*Signature|Alternate Art[^)]*|Serial Numbered|[^)]*[Pp]romo|[^)]*(?:19|20)\\d{2}[^)]*|Parallel|PR-EX|Winner|Demo Deck Exclusive";
export const WEISS_SCHWARZ_PRODUCT_VARIANT_TAG_PATTERN = new RegExp(
  String.raw`(?:\s*\((?:(?:[A-Z]{1,5}|uR)[+*]{0,3}|[a-z](?: [A-Z]{2,5})?|\d+[a-z]?|E\d+[A-Z]?|Yellow|Red|Blue|Green|Tentative|${WEISS_SCHWARZ_SAME_ART_TAG_ALTERNATIVES})\))+$`,
);
export const WEISS_SCHWARZ_RARE_PRINTING_NAME_PATTERN = String.raw`\((?:(?!(?:C|U|R|RR|CC|CR|TD|N|TBA)\))[A-Z]{2,5}[+*]{0,3}|uR|[a-z] [A-Z]{2,5}|${WEISS_SCHWARZ_SAME_ART_TAG_ALTERNATIVES})\)`;
export const WEISS_SCHWARZ_TEXT_LINE_BREAK_PATTERN = /[^\S\n]*\n\s*/g;
export const WEISS_SCHWARZ_COLLECTOR_NUMBER_RARITY_SUFFIX_PATTERN = /\s.*$/;
export const WEISS_SCHWARZ_COLLECTOR_NUMBER_SEPARATOR_PATTERN = /[/-]/;
export const WEISS_SCHWARZ_SET_BEFORE_CARD_NUMBER_PATTERN = /^(.+)-[^-]+$/;
export const WEISS_SCHWARZ_SET_WITHOUT_DASH_PATTERN = /^([^/]+\/[A-Z]+\d+)/;
export const WEISS_SCHWARZ_SET_ABBREVIATION_TRAILING_SLASH_PATTERN = /\/+$/;
export const WEISS_SCHWARZ_RARITY_NAMES: Record<string, string> = {
  C: "Common",
  U: "Uncommon",
  R: "Rare",
  RR: "Double Rare",
  "RR+": "Double Rare Plus",
  RRR: "Triple Rare",
  "RRR+": "Triple Rare Plus",
  SR: "Super Rare",
  SP: "Special Rare",
  SSP: "Super Special Rare",
  SEC: "Secret Rare",
  "SEC+": "Secret Rare Plus",
  CC: "Climax Common",
  CR: "Climax Rare",
  TD: "Trial Deck",
  PR: "Promo",
  N: "Normal",
  OFR: "Over-Frame Rare",
  XR: "Extra Rare",
  HR: "High Rare",
};

export const FAB_STANDARD_FOILING = "S";
export const FAB_TCGPLAYER_FOIL_NAMES: Record<string, string> = {
  S: "Normal",
  R: "Rainbow Foil",
  C: "Cold Foil",
  G: "Cold Foil",
};
export const FAB_TCGPLAYER_EDITION_PREFIXES: Record<string, string> = {
  A: "1st Edition ",
  F: "1st Edition ",
  U: "Unlimited Edition ",
};

export const FAB_TCGPLAYER_CATEGORY_ID = 62;
export const FAB_LANGUAGES = ["en"];
export const FAB_NO_EDITION = "N";
export const FAB_TCGPLAYER_EDITION_CODES: [prefix: string, edition: string][] = [
  ["1st Edition ", "F"],
  ["Unlimited Edition ", "U"],
];
export const FAB_TCGPLAYER_FOILING_CODES: [pattern: RegExp, foiling: string][] = [
  [/gold/i, "G"],
  [/cold/i, "C"],
  [/foil/i, "R"],
];
export const FAB_RARITY_CODES: Record<string, string> = {
  Common: "C",
  Rare: "R",
  "Super Rare": "S",
  Majestic: "M",
  Legendary: "L",
  Fabled: "F",
  Token: "T",
  Promo: "P",
  Basic: "B",
  Marvel: "V",
};
export const FAB_PITCH_BY_COLOR: Record<string, string> = {
  Red: "1",
  Yellow: "2",
  Blue: "3",
};
export const FAB_ART_VARIATION_CODES: Record<string, string> = {
  "Extended Art": "EA",
  "Alternate Art": "AA",
  "Full Art": "FA",
  Marvel: "MV",
};
export const FAB_PRODUCT_FINISH_TAGS = new Set(["Rainbow Foil", "Cold Foil"]);
export const FAB_PRODUCT_NUMBER_SUFFIX_PATTERN = /\s+-\s+[A-Z]+\d+[A-Z]*$/;
export const FAB_PRODUCT_TRAILING_TAG_PATTERN = /\s*\(([^()]+)\)$/;
export const FAB_PRODUCT_NUMBER_TAG_PATTERN = /^[A-Z]*\d+[A-Z]*(-[A-Z]+)?$/;export const FAB_COLLECTOR_NUMBER_PATTERN = /^([A-Z]+)\d+/;
export const FAB_GENERATED_CARD_ID_SEPARATOR_PATTERN = /[^a-z0-9]+/g;
export const FAB_GENERATED_PRINTING_ID_PATTERN = /^(\d+)-[A-Z]{2}$/;
export const FAB_EXT_KEYS = {
  text: ["description", "Description"],
  flavorText: ["flavorText", "Flavor Text"],
  cardType: ["cardType", "CardType"],
  cardSubType: ["cardSubType", "CardSubType"],
  class: ["class", "Class"],
  talent: ["talent", "Talent"],
  cost: ["cost", "Cost"],
  pitch: ["pitchValue", "Pitch Value"],
  power: ["power", "Power"],
  defense: ["defenseValue", "Defense Value"],
  life: ["life", "Life"],
  intellect: ["intellect", "Intellect"],
} as const;

export const FAB_FALLBACK_TCGPLAYER_SUBTYPES = {
  price: ["Normal", "1st Edition Normal", "Unlimited Edition Normal"],
  priceFoil: [
    "Rainbow Foil",
    "Cold Foil",
    "1st Edition Rainbow Foil",
    "1st Edition Cold Foil",
    "Unlimited Edition Rainbow Foil",
    "Unlimited Edition Cold Foil",
  ],
};

export const GRAND_ARCHIVE_RARITY_NAMES: Record<number, string> = {
  1: "Common",
  2: "Uncommon",
  3: "Rare",
  4: "Super Rare",
  5: "Ultra Rare",
  6: "Promotional Rare",
  7: "Collector Super Rare",
  8: "Collector Ultra Rare",
  9: "Collector Promo Rare",
};
export const GRAND_ARCHIVE_BACK_ORIENTATION = "back";
export const GRAND_ARCHIVE_PROMO_RARITIES = new Set([6, 9]);

export const MATCH_MAX_DISTANCE_RATIO = 0.9;

export const EXIF_ORIENTATION_TRANSPOSED_FROM = 5;

export const MILO_EMBEDDING_DIM = 128;
export const CARD_MATCH_SEARCH_MAX_WORKERS = 4;
export const PI_CARD_MATCH_SEARCH_MAX_WORKERS = 2;
export const CARD_MATCH_SEARCH_MAX_WAITING = 64;
export const CARD_MATCH_INDEX_LOADING_MESSAGE = "Card matching is still loading. Try again in a moment.";
export const CARD_MATCH_SEARCH_BUSY_MESSAGE = "Card matching is busy. Try again in a moment.";
export const CARD_MATCH_SEARCH_WORKER_COUNT_ENV = "CARD_MATCH_SEARCH_WORKERS";
export const CARD_MATCH_ARRAYS_SHARED_WITH_WORKERS: ReadonlySet<string> = new Set([
  "frontEmbeddings",
  "frontEmbeddingScales",
  "backEmbeddings",
  "backEmbeddingScales",
  "backFaceIndexByRow",
]);

export const CARD_SETS_CACHE_TTL_MS = 15 * 60 * 1000;

export const CARD_MATCH_LIMIT = 5;

export const CARD_MATCH_RUNNER_UP_SEARCH_LIMIT = 20;

export const CARD_MATCH_WIDE_RUNNER_UP_SEARCH_LIMIT = 200;

export const REGULAR_PRINTING_MAX_ART_DISTANCE = 0.1;

export const CARD_MATCH_INDEX_PAGE_SIZE = 10_000;
export const CARD_MATCH_EMBEDDING_SEND_HEADER_BYTES = 4;
export const CARD_MATCH_HALFVEC_MIN_PGVECTOR_VERSION = "0.7.0";
export const CARD_MATCH_INDEX_WARMUP_CONCURRENCY = 3;
export const CARD_MATCH_INDEX_PI_WARMUP_CONCURRENCY = 1;
export const CARD_MATCH_INDEX_REVALIDATE_MS = 60_000;
export const CARD_MATCH_INDEX_RELOAD_QUIET_MS = 5 * 60_000;
export const CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS = 30 * 60_000;
export const CARD_MATCH_INDEX_LOAD_WAIT_MS = 15_000;
export const CARD_MATCH_GAME_LANGS_CACHE_MAX_ENTRIES = 100;
export const CARD_MATCH_INDEX_ROWS_PER_EVENT_LOOP_TURN = 2_000;
export const CARD_MATCH_INDEX_ESTIMATED_STRING_OVERHEAD_BYTES = 32;
export const CARD_MATCH_INDEX_UUID_BYTES = 16;
export const CARD_MATCH_INDEX_CANONICAL_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const CARD_MATCH_INDEX_INT8_EMBEDDING_MAX = 127;
export const CARD_MATCH_INDEX_DEFAULT_MAX_MB = 1024;
export const CARD_MATCH_INDEX_PI_DEFAULT_MAX_MB = 384;
export const CARD_MATCH_INDEX_EVICTION_MIN_IDLE_MS = 10 * 60_000;
export const RANDOM_SAMPLE_CANDIDATE_MULTIPLIER = 5;

export const MATCH_GAME_KEYS_MAX = 12;

export const GAME_ONLY_MATCH_FACE_LIMIT = 1;

export const GAME_ONLY_MATCH_MESSAGE = "Matched the card's game.";

export const GAME_ONLY_TEXT_SEARCH_MESSAGE = "This collection sorts by game and does not read card text.";

export const CATALOG_RELEASE_DATE_PATTERN = "^[0-9]{4}-[0-9]{2}-[0-9]{2}";

export const CATALOG_LEADING_COLLECTOR_NUMBER_PATTERN = "^[0-9]{1,9}";
export const STORED_CARD_CACHE_TTL_MS = 10 * 60_000;
export const STORED_CARD_CACHE_MAX_ENTRIES = 5_000;
export const SLOW_IDENTIFY_REQUEST_LOG_MS = 250;
export const CATALOG_SEARCH_CACHE_TTL_MS = 60_000;
export const CATALOG_SEARCH_CACHE_MAX_ENTRIES = 300;
export const GAMES_LIST_CACHE_MAX_AGE_MS = 60_000;
export const ORG_OCR_SETTING_CACHE_TTL_MS = 30_000;
export const ORG_OCR_SETTING_CACHE_MAX_ENTRIES = 5_000;
export const CARD_IMAGE_PROXY_CACHE_CONTROL =
  "public, max-age=604800, stale-while-revalidate=86400";
export const CARD_MATCH_SNAPSHOT_MAGIC = "MVCI";
export const CARD_MATCH_SNAPSHOT_FORMAT_VERSION = 2;
export const CARD_MATCH_SNAPSHOT_ALIGNMENT_BYTES = 8;
export const CARD_MATCH_SNAPSHOT_OBJECT_PREFIX = "system/card-match-index/";
export const CARD_MATCH_SNAPSHOT_DIRECTORY = "card-match-index";
export const CARD_MATCH_SNAPSHOT_CONTENT_TYPE = "application/octet-stream";
export const CARD_MATCH_SNAPSHOT_ARRAY_FIELDS = [
  ["cardIdReferenceByRow", Int32Array],
  ["cardIdUuidBytes", Uint8Array],
  ["cardIdTextOffsets", Int32Array],
  ["nameIndexByRow", Int32Array],
  ["setCodeIndexByRow", Int32Array],
  ["collectorNumberIndexByRow", Int32Array],
  ["rarePrinting", Uint8Array],
  ["promoPrinting", Uint8Array],
  ["printedLanguageCode", Int8Array],
  ["printedSetTotals", Int32Array],
  ["playPokemonStamp", Int8Array],
  ["printingMarkGroupIds", Int32Array],
  ["frontEmbeddings", Int8Array],
  ["frontEmbeddingScales", Float32Array],
  ["backEmbeddings", Int8Array],
  ["backEmbeddingScales", Float32Array],
  ["backFaceIndexByRow", Int32Array],
] as const;
export const CARD_MATCH_FLAGS_FILL_BATCH_SIZE = 2_000;
export const CARD_MATCH_FLAGS_FINGERPRINT_MAX = 0x7fffffff;
export const RANDOM_SAMPLE_RATE_LIMIT_REQUESTS = 20;
export const RANDOM_SAMPLE_RATE_LIMIT_WINDOW_MS = 60_000;
export const RANDOM_SAMPLE_RATE_LIMIT_MAX_ENTRIES = 5_000;
export const RANDOM_SAMPLE_RATE_LIMITED_MESSAGE =
  "Too many random card samples. Try again in a minute.";
export const CATALOG_SEARCH_MAX_OFFSET = 1_000;
export const CATALOG_SEARCH_QUERY_MAX_LENGTH = 200;
