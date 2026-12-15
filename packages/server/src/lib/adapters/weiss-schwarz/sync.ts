import {
  WEISS_SCHWARZ_LANGUAGES,
  WEISS_SCHWARZ_TCGPLAYER_CATEGORY_ID,
} from "../../constants/card-search";
import { WEISS_SCHWARZ_DEFAULT_URL } from "../../constants/urls";
import { createTcgtrackingCatalogSyncSource } from "../../tcgtracking/catalog-sync-source";
import { weissSchwarzCardName, weissSchwarzSetCode } from "./search";

export const weissSchwarzSyncSource = createTcgtrackingCatalogSyncSource({
  gameKey: "weissschwarz",
  label: "Weiß Schwarz (TCGTracking)",
  gameName: "Weiß Schwarz",
  defaultUrl: WEISS_SCHWARZ_DEFAULT_URL,
  languages: WEISS_SCHWARZ_LANGUAGES,
  categoryId: WEISS_SCHWARZ_TCGPLAYER_CATEGORY_ID,
  cardName: weissSchwarzCardName,
  setCode: weissSchwarzSetCode,
});
