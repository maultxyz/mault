export interface ScryfallImageUris {
  small: string;
  normal: string;
  large?: string;
  png?: string;
}

export interface ScryfallCardFace {
  name?: string;
  printed_name?: string;
  mana_cost?: string;
  oracle_text?: string;
  printed_text?: string;
  power?: string;
  toughness?: string;
  artist?: string;
  image_uris?: ScryfallImageUris;
}

export interface ScryfallApiCard {
  id: string;
  lang?: string;
  name: string;
  printed_name?: string;
  image_uris?: ScryfallImageUris;
  card_faces?: ScryfallCardFace[];
  mana_cost?: string;
  cmc?: number;
  type_line: string;
  printed_type_line?: string;
  oracle_text?: string;
  printed_text?: string;
  power?: string;
  toughness?: string;
  color_identity: string[];
  set: string;
  set_name: string;
  collector_number: string;
  rarity: string;
  artist?: string;
  scryfall_uri: string;
  illustration_id?: string;
  finishes?: string[];
  promo_types?: string[];
  set_type?: string;
  frame?: string;
  layout?: string;
  border_color?: string;
  frame_effects?: string[];
  tcgplayer_id?: number;
  tcgplayer_etched_id?: number;
  cardmarket_id?: number;
  englishPrintingCardmarketId?: number;
  scryfall_symbol_set?: string;
}

export interface ScryfallTcgplayerProductName {
  baseName: string;
  foilType: string | null;
}

export type ScryfallBulkCard = {
  id: string;
  name: string;
  printed_name?: string;
  lang: string;
  set: string;
  collector_number?: string;
  cardmarket_id?: number;
  image_uris?: ScryfallImageUris;
  card_faces?: { name?: string; image_uris?: ScryfallImageUris }[];
};

export type ScryfallLandCycleIndex = ReadonlyMap<string, readonly string[]>;

export interface ScryfallLandCycleIndexLoad {
  loadedAt: number;
  index: Promise<ScryfallLandCycleIndex>;
}

export type ScryfallSymbolSetIndex = ReadonlyMap<string, string>;

export interface ScryfallSymbolSetIndexLoad {
  loadedAt: number;
  index: Promise<ScryfallSymbolSetIndex>;
}

export interface ScryfallSet {
  code: string;
  parent_set_code?: string;
  icon_svg_uri?: string;
}

export interface ScryfallSetList {
  data?: ScryfallSet[];
}

export interface ScryfallSearchPage {
  data?: { name?: string }[];
  has_more?: boolean;
  next_page?: string;
}
