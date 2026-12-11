import type { SyncSource } from "../../interfaces/card-search";
import type { TcgtrackingSku } from "../../interfaces/tcgtracking";
import { markSyncFetchIncomplete } from "../../sync-job/fetch-completeness";
import {
  CARD_API_HEADERS,
  FAB_GENERATED_PRINTING_ID_PATTERN,
  FAB_LANGUAGES,
  FAB_TCGPLAYER_CATEGORY_ID,
} from "../../constants/card-search";
import { FAB_DEFAULT_URL, TCGTRACKING_API_ROOT } from "../../constants/urls";
import {
  fetchTcgtrackingProductEntry,
  fetchTcgtrackingSetSkus,
  loadTcgtrackingCatalog,
} from "../../tcgtracking/catalog";
import { loadFabStoredPrintings } from "./stored-printings";
import { buildFabSyncCards } from "./tcgtracking-cards";

export const fabSyncSource: SyncSource = {
  gameKey: "fab",
  label: "Flesh and Blood (TCGTracking)",
  defaultUrl: FAB_DEFAULT_URL,
  fetchHeaders: CARD_API_HEADERS,
  languages: FAB_LANGUAGES,
  async fetchCards(_baseUrl, addLog, _lang, signal) {
    const entries = (
      await loadTcgtrackingCatalog(FAB_TCGPLAYER_CATEGORY_ID, addLog, signal)
    ).filter((entry) => entry.product.number?.trim());
    const setIds = [...new Set(entries.map((entry) => entry.set.id))];
    addLog(`Fetching Flesh and Blood finishes for ${setIds.length} sets...`);
    const skusByProductId = new Map<number, TcgtrackingSku[]>();
    const loadedSetIds = new Set<number>();
    for (const setId of setIds) {
      if (signal?.aborted) throw new Error("Flesh and Blood fetch aborted");
      try {
        const skus = await fetchTcgtrackingSetSkus(FAB_TCGPLAYER_CATEGORY_ID, setId);
        for (const [productId, productSkus] of skus) skusByProductId.set(productId, productSkus);
        loadedSetIds.add(setId);
      } catch (err) {
        markSyncFetchIncomplete(`TCGTracking finishes for set ${setId} skipped`);
        addLog(
          `Flesh and Blood set ${setId} skipped: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    const cards = buildFabSyncCards(
      entries.filter((entry) => loadedSetIds.has(entry.set.id)),
      skusByProductId,
      await loadFabStoredPrintings(),
    );
    addLog(`Built ${cards.length} Flesh and Blood printings from ${entries.length} products.`);
    return cards;
  },
  async fetchOne(id) {
    const stored = await loadFabStoredPrintings([id]);
    const productId =
      stored.productIdByPrintingId.get(id) ??
      Number(id.match(FAB_GENERATED_PRINTING_ID_PATTERN)?.[1] ?? NaN);
    const urls = [`${TCGTRACKING_API_ROOT}/products/${Number.isInteger(productId) ? productId : id}`];
    if (!Number.isInteger(productId)) return { card: null, urls };
    const entry = await fetchTcgtrackingProductEntry(FAB_TCGPLAYER_CATEGORY_ID, productId);
    if (!entry?.product.number?.trim()) return { card: null, urls };
    const skus = await fetchTcgtrackingSetSkus(FAB_TCGPLAYER_CATEGORY_ID, entry.set.id);
    const match = buildFabSyncCards([entry], skus, stored).find((card) => card.id === id);
    if (!match) return { card: null, urls };
    const { id: _id, ...card } = match;
    return { card, urls };
  },
};
