export interface OrderLineCandidateDemand {
  normalizedName: string;
  missing: number;
}

export interface OrderLineCandidateRequest {
  line_index: number;
  name: string;
  set_code: string | null;
  set_name: string | null;
  set_name_without_code: string | null;
  collector_number: string | null;
  collector_number_key: string | null;
  condition: string | null;
  cardmarket_condition: string | null;
  is_foil: boolean | null;
  language: string | null;
  card_keys: string[] | null;
  candidate_limit: number;
}

export interface OrderLineProductMatch {
  cardKeys: string[];
  name: string | null;
}

export interface OrderLineOwnedProductRow {
  game_key: string;
  card_id: string;
  stamp: string | null;
  name: string;
  tcgplayer_product_id: string | null;
  cardmarket_product_id: string | null;
}

export interface OrderLineSkuCardRow {
  card_id: string;
  lang: string;
  data: unknown;
}

export interface OrderLineSkuCopyRow {
  scan_id: string;
  card_id: string;
  lang: string;
  condition: string | null;
  language: string;
  is_foil: boolean | null;
  foil_type: string | null;
  stamp: string | null;
}

export interface OrderLineCandidateRow {
  line_index: number;
  scan_id: string;
}
