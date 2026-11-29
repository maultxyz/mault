import type { TcgplayerHandListingItem, TcgplayerHandListingItemStatus } from "@magic-vault/shared";
import { SAVE_REDIRECT_MAX_WAIT_MS, TCGPLAYER_INVENTORY_URL, TCGPLAYER_PRODUCT_MANAGE_URL_PREFIX } from "./constants";
import type { HandListing } from "./interfaces";

export function nextTodoIndex(items: TcgplayerHandListingItem[], afterIndex: number): number {
  for (let offset = 1; offset <= items.length; offset += 1) {
    const index = (afterIndex + offset) % items.length;
    if (items[index].status === "todo") return index;
  }
  return -1;
}

export function withItemStatus(
  handListing: HandListing,
  itemIndex: number,
  status: TcgplayerHandListingItemStatus,
): HandListing {
  const items = handListing.items.map((item, index) => (index === itemIndex ? { ...item, status } : item));
  const nextIndex = nextTodoIndex(items, itemIndex);
  return { ...handListing, items, currentIndex: nextIndex === -1 ? itemIndex : nextIndex, savingItemIndex: null, savingStartedAt: null };
}

export function handListingDoneCount(items: TcgplayerHandListingItem[]): number {
  return items.filter((item) => item.status !== "todo").length;
}

export function isHandListingFinished(items: TcgplayerHandListingItem[]): boolean {
  return items.every((item) => item.status !== "todo");
}

export function tcgplayerProductManageUrl(item: Pick<TcgplayerHandListingItem, "productId">): string {
  return item.productId ? `${TCGPLAYER_PRODUCT_MANAGE_URL_PREFIX}${item.productId}` : TCGPLAYER_INVENTORY_URL;
}

function urlWithoutQuery(pageUrl: string): string {
  const url = new URL(pageUrl);
  return `${url.origin}${url.pathname}`.replace(/\/$/, "");
}

export function isProductManagePageFor(item: Pick<TcgplayerHandListingItem, "productId">, pageUrl: string): boolean {
  return item.productId != null && urlWithoutQuery(pageUrl) === tcgplayerProductManageUrl(item);
}

export function savedItemIndex(handListing: HandListing, pageUrl: string, now: Date): number | null {
  const itemIndex = handListing.savingItemIndex;
  if (itemIndex == null || !handListing.savingStartedAt) return null;
  const item = handListing.items[itemIndex];
  const isCatalogPageForItem =
    item?.productId != null &&
    urlWithoutQuery(pageUrl) === TCGPLAYER_INVENTORY_URL &&
    new URL(pageUrl).searchParams.get("productId") === item.productId;
  const millisecondsSinceSave = now.getTime() - new Date(handListing.savingStartedAt).getTime();
  return isCatalogPageForItem && millisecondsSinceSave <= SAVE_REDIRECT_MAX_WAIT_MS ? itemIndex : null;
}
