import { CARD_API_HEADERS } from "./constants/card-search";
import {
  CARDMARKET_PRODUCT_LIST_ATTEMPTS,
  CARDMARKET_PRODUCT_LIST_RETRY_WAIT_MS,
} from "./constants/cardmarket-links";
import { CARDMARKET_DOWNLOAD_TIMEOUT_MS } from "./constants/timing";
import { CARDMARKET_CATALOG_URL } from "./constants/urls";
import type { CardmarketProduct, CardmarketProductsFile } from "./interfaces/cardmarket";

export async function requestCardmarketFile(
  url: string,
  { method = "GET", signal }: { method?: string; signal?: AbortSignal } = {},
): Promise<Response> {
  const timeout = AbortSignal.timeout(CARDMARKET_DOWNLOAD_TIMEOUT_MS);
  const res = await fetch(url, {
    method,
    headers: CARD_API_HEADERS,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok) throw new Error(`${method} ${url} failed: HTTP ${res.status}`);
  return res;
}

export async function downloadCardmarketProducts(
  gameId: number,
  signal?: AbortSignal,
): Promise<CardmarketProduct[]> {
  const url = `${CARDMARKET_CATALOG_URL}/productList/products_singles_${gameId}.json`;
  const list = (await (
    await requestCardmarketFile(url, { signal })
  ).json()) as CardmarketProductsFile;
  return list.products;
}

export async function downloadCardmarketProductsWithRetries(
  gameId: number,
  signal?: AbortSignal,
): Promise<CardmarketProduct[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await downloadCardmarketProducts(gameId, signal);
    } catch (err) {
      if (signal?.aborted || attempt >= CARDMARKET_PRODUCT_LIST_ATTEMPTS) throw err;
      await new Promise((resolve) => setTimeout(resolve, CARDMARKET_PRODUCT_LIST_RETRY_WAIT_MS));
    }
  }
}
