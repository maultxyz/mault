import {
  FAB_STANDARD_FOILING,
  FAB_TCGPLAYER_EDITION_PREFIXES,
  FAB_TCGPLAYER_FOIL_NAMES,
} from "../../constants/card-search";

export function fabProductFinishKey(productId: number, tcgplayerSubType: string): string {
  return `${productId}|${tcgplayerSubType}`;
}

export function fabTcgplayerSubType(edition: string, foiling: string): string {
  const foil =
    FAB_TCGPLAYER_FOIL_NAMES[foiling] ?? FAB_TCGPLAYER_FOIL_NAMES[FAB_STANDARD_FOILING];
  return `${FAB_TCGPLAYER_EDITION_PREFIXES[edition] ?? ""}${foil}`;
}
