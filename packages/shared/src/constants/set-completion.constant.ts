export const SET_COMPLETION_STATUSES = ["all", "started", "complete", "notStarted"] as const;

export const SET_COMPLETION_SORTS = ["completion", "name", "owned", "missing"] as const;

export const SET_COMPLETION_PAGE_SIZE = 24;

export const SET_PREVIEW_IMAGES_MAX = 3;

export const SET_CARD_OWNERSHIPS = ["all", "owned", "missing"] as const;

export const SET_CARD_SORTS = ["number", "name", "copies"] as const;

export const SET_COMPLETION_SET_CODE_MAX_LENGTH = 100;

export const SET_COMPLETION_ALL_COLLECTIONS = "all";

export const SET_CARD_PLACES_SHOWN_MAX = 2;

export const SET_MOST_VALUABLE_MISSING_MAX = 5;

export const SET_COMPLETION_GOALS = ["single", "playset"] as const;

export const PLAYSET_SIZE_BY_GAME_KEY: Readonly<Record<string, number>> = {
  mtg: 4,
  pokemon: 4,
  pokemonjp: 4,
  gundam: 4,
  digimon: 4,
  unionarena: 4,
  weissschwarz: 4,
  lorcana: 4,
  onepiece: 4,
  grandarchive: 4,
  yugioh: 3,
  fab: 3,
  riftbound: 3,
  swu: 3,
  elestrals: 3,
  cyberpunk: 3,
};
