import {
  TCGPLAYER_LISTING_METHODS,
  TCGPLAYER_SYNC_MODES,
} from "../../shared/src/constants/tcgplayer-listings.constant";
import type {
  TcgplayerSyncMode,
  TcgplayerSyncPlan,
} from "../../shared/src/interfaces/tcgplayer-listings.interface";
import {
  buildTcgplayerHandListingItems,
  buildTcgplayerImportCsv,
  planTcgplayerSync,
  tcgplayerPricesSent,
} from "../../shared/src/tcgplayer-listings";
import { pricesSentForHandListingItems } from "./lib/prices-sent";
import {
  listCollections,
  listTcgplayerListings,
  listTcgplayerStockRemovals,
  markTcgplayerStockRemoved,
} from "./lib/api";
import {
  ALL_COLLECTIONS_OPTION,
  MAULT_URL,
  MAULT_API_KEY_SETTINGS_PATH,
  MAULT_PRICING_SETTINGS_PATH,
  MESSAGE_TYPES,
  PREVIEW_ROW_LIMIT,
  TCGPLAYER_CSV_FILENAME_PREFIX,
  TCGPLAYER_CSV_IMPORT_MIN_SELLER_LEVEL,
  TCGPLAYER_ORIGIN,
  TCGPLAYER_PRICING_URL,
} from "./lib/constants";
import { announce, button, element, replaceChildrenKeepingFocus } from "./lib/dom";
import { errorMessage } from "./lib/errors";
import { downloadCsv } from "./lib/file-input";
import { handListingDoneCount, tcgplayerProductManageUrl } from "./lib/hand-listing";
import { formatCount, formatTimeAgo, formatUsdOrDash, t } from "./lib/i18n";
import { listingLimitStatus } from "./lib/listing-limit";
import type {
  AttachResult,
  HandListing,
  MarketplaceStockRemovalRow,
  MaultCollection,
  MessageResult,
  PendingSync,
  PopupState,
} from "./lib/interfaces";
import { confirmPendingSync } from "./lib/pending-sync";
import {
  clearConnection,
  clearHandListing,
  clearPendingSync,
  loadCachedCollections,
  loadCachedPanelData,
  loadCachedListings,
  loadConnection,
  loadHandListing,
  loadListingMethod,
  loadMode,
  loadPendingSync,
  loadSelectedCollection,
  loadSellerLevel,
  saveCachedCollections,
  saveCachedListings,
  saveConnection,
  saveHandListing,
  saveListingMethod,
  saveMode,
  savePendingSync,
  saveSelectedCollection,
} from "./lib/storage";
import { csvFilename } from "./lib/urls";

const app = document.getElementById("app")!;
const announcer = document.getElementById("announcer")!;
const state: PopupState = {
  connection: null,
  collections: [],
  collectionId: ALL_COLLECTIONS_OPTION,
  mode: "listAndPrice",
  listingMethod: "csvImport",
  listings: null,
  listingsFetchedAt: null,
  isRefreshing: false,
  pendingSync: null,
  handListing: null,
  isLoading: true,
  isBusy: false,
  error: null,
  notice: null,
  draftApiKey: "",
  sellerLevel: null,
  recentlyListedBatches: null,
  stockRemovals: null,
  isMarkingStockRemoved: false,
};
let isPreviewOpen = false;

function update(changes: Partial<PopupState>) {
  Object.assign(state, changes);
  render();
}

function currentPlan(): TcgplayerSyncPlan | null {
  return state.listings ? planTcgplayerSync(state.listings, state.mode) : null;
}

function selectableCollectionId(collections: MaultCollection[], collectionId: string): string {
  return collections.some((collection) => collection.id === collectionId) ? collectionId : ALL_COLLECTIONS_OPTION;
}

async function refreshListings() {
  const connection = state.connection;
  if (!connection) return;
  update({ isRefreshing: true, isLoading: state.listings == null, error: null, notice: null });
  try {
    const collections = await listCollections(connection);
    await saveCachedCollections(collections);
    const collectionId = selectableCollectionId(collections, state.collectionId);
    const [listings, stockRemovals] = await Promise.all([
      listTcgplayerListings(connection, collectionId),
      listTcgplayerStockRemovals(connection),
    ]);
    const fetchedAt = new Date().toISOString();
    await saveCachedListings(collectionId, { listings, fetchedAt });
    update({
      collections,
      collectionId,
      listings,
      stockRemovals,
      listingsFetchedAt: fetchedAt,
      isLoading: false,
      isRefreshing: false,
    });
  } catch (error) {
    update({ error: errorMessage(error), isLoading: false, isRefreshing: false });
  }
}

async function showStoredListings() {
  const cached = await loadCachedListings(state.collectionId);
  if (cached) update({ listings: cached.listings, listingsFetchedAt: cached.fetchedAt, isLoading: false });
  else update({ listings: null, listingsFetchedAt: null });
  await refreshListings();
}

async function connect(form: HTMLFormElement) {
  const data = new FormData(form);
  state.draftApiKey = String(data.get("apiKey") ?? "").trim();
  const apiKey = state.draftApiKey;
  if (!apiKey) {
    update({ error: t("errorConnectFields") });
    return;
  }
  update({ isBusy: true, error: null });
  const connection = { apiKey };
  try {
    const collections = await listCollections(connection);
    await saveConnection(connection);
    await saveCachedCollections(collections);
    update({ connection, collections, isBusy: false, draftApiKey: "" });
    await refreshListings();
  } catch (error) {
    update({ error: errorMessage(error), isBusy: false });
  }
}

async function disconnect() {
  await clearConnection();
  update({
    connection: null,
    collections: [],
    listings: null,
    listingsFetchedAt: null,
    pendingSync: null,
    handListing: null,
    error: null,
    notice: null,
  });
}

function pendingSyncFrom(plan: TcgplayerSyncPlan, mode: TcgplayerSyncMode): PendingSync {
  return {
    csv: buildTcgplayerImportCsv(plan, mode),
    filename: csvFilename(TCGPLAYER_CSV_FILENAME_PREFIX, new Date()),
    mode,
    cardIdsToMarkListed: plan.cardIdsToMarkListed,
    pricesSent: tcgplayerPricesSent(plan, mode),
    newCopyCount: plan.newCopyCount,
    priceUpdateCount: plan.priceUpdateCount,
    createdAt: new Date().toISOString(),
    isAttached: false,
  };
}

async function openTcgplayerTab(url: string) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id != null && tab.url?.startsWith(TCGPLAYER_ORIGIN)) await chrome.tabs.update(tab.id, { url });
  else await chrome.tabs.create({ url });
  window.close();
}

async function startHandListing(plan: TcgplayerSyncPlan) {
  if (state.listingMethod === "csvImport") return;
  const handListing: HandListing = {
    method: state.listingMethod,
    mode: state.mode,
    items: buildTcgplayerHandListingItems(plan, state.mode),
    pricesSent: pricesSentForHandListingItems(plan, state.mode),
    currentIndex: 0,
    createdAt: new Date().toISOString(),
  };
  if (handListing.items.length === 0) return;
  await clearPendingSync();
  await saveHandListing(handListing);
  update({ handListing, pendingSync: null });
  await openTcgplayerTab(tcgplayerProductManageUrl(handListing.items[0]));
}

async function endHandListing() {
  await clearHandListing();
  update({ handListing: null });
  await showStoredListings();
}

async function sendToTcgplayer(plan: TcgplayerSyncPlan) {
  const pendingSync = pendingSyncFrom(plan, state.mode);
  await clearHandListing();
  await savePendingSync(pendingSync);
  update({ pendingSync, handListing: null });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id != null && tab.url?.startsWith(TCGPLAYER_ORIGIN)) {
    const result = (await chrome.tabs
      .sendMessage(tab.id, { type: MESSAGE_TYPES.attachCsv })
      .catch(() => null)) as AttachResult | null;
    if (result) {
      update({ notice: result.ok ? t("noticeAttached") : t("noticeOpenImport") });
      return;
    }
    await chrome.tabs.reload(tab.id);
    window.close();
    return;
  }
  await chrome.tabs.create({ url: TCGPLAYER_PRICING_URL });
  window.close();
}

async function confirmSent() {
  update({ isBusy: true, error: null });
  const result: MessageResult = await confirmPendingSync();
  if (!result.ok) {
    update({ isBusy: false, error: result.error ?? t("errorGeneric") });
    return;
  }
  await showStoredListings();
  update({ isBusy: false, pendingSync: null, notice: t("noticeMarked", formatCount(result.count ?? 0)) });
}

function openMault(path: string) {
  void chrome.tabs.create({ url: `${MAULT_URL}${path}` });
}

function header(): HTMLElement {
  return element("header", { className: "header" }, [
    element("img", { attrs: { src: "icons/icon-192.png", alt: "", width: "24", height: "24" } }),
    element("h1", { text: t("extensionName") }),
  ]);
}

function messages(): HTMLElement | null {
  if (!state.error && !state.notice) return null;
  return element("div", { className: "messages" }, [
    state.error ? element("p", { className: "callout error", text: state.error }) : null,
    state.notice ? element("p", { className: "callout success", text: state.notice }) : null,
  ]);
}

function renderConnect(): HTMLElement {
  const form = element("form", { className: "stack" }, [
    element("p", { className: "muted", text: t("connectIntro") }),
    element("label", { className: "field" }, [
      element("span", { text: t("connectKeyLabel") }),
      element("input", {
        attrs: { name: "apiKey", type: "password", value: state.draftApiKey, required: "", autocomplete: "off" },
      }),
      element("span", { className: "hint", text: t("connectKeyHint") }),
    ]),
    element("div", { className: "actions" }, [
      element("button", {
        className: "button primary",
        text: state.isBusy ? t("connecting") : t("connect"),
        attrs: { type: "submit", ...(state.isBusy ? { disabled: "" } : {}) },
      }),
      button(t("createApiKey"), () => openMault(MAULT_API_KEY_SETTINGS_PATH), "button ghost"),
    ]),
  ]);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void connect(form);
  });
  return form;
}

function renderPendingSync(pendingSync: PendingSync): HTMLElement {
  return element("section", { className: "card pending", attrs: { "aria-labelledby": "pending-title" } }, [
    element("h2", { text: t("pendingTitle"), attrs: { id: "pending-title" } }),
    element("p", {
      className: "muted",
      text:
        pendingSync.cardIdsToMarkListed.length > 0
          ? t("pendingDescription", formatCount(pendingSync.cardIdsToMarkListed.length))
          : t("pendingDescriptionPrices"),
    }),
    element("div", { className: "actions" }, [
      button(t("pendingConfirm"), () => void confirmSent(), "button primary"),
      button(t("downloadCsv"), () => downloadCsv(pendingSync)),
      button(t("pendingDiscard"), () => {
        void clearPendingSync().then(() => update({ pendingSync: null }));
      }, "button ghost"),
    ]),
  ]);
}

function renderHandListing(handListing: HandListing): HTMLElement {
  const current = handListing.items[handListing.currentIndex];
  const doneCount = handListingDoneCount(handListing.items);
  return element("section", { className: "card pending stack", attrs: { "aria-labelledby": "hand-title" } }, [
    element("h2", { text: t("handInProgressTitle"), attrs: { id: "hand-title" } }),
    element("progress", {
      attrs: { max: String(handListing.items.length), value: String(doneCount), "aria-label": t("handProgressLabel") },
    }),
    element("p", {
      className: "muted",
      text: t("handProgress", [formatCount(doneCount), formatCount(handListing.items.length)]),
    }),
    current && current.status === "todo"
      ? element("p", { className: "next-card" }, [
          element("span", { className: "hint", text: t("handNextCard") }),
          element("span", { className: "row-name", text: `${current.productName} (${current.condition})` }),
        ])
      : null,
    current
      ? button(t("handContinue"), () => void openTcgplayerTab(tcgplayerProductManageUrl(current)), "button primary cta")
      : null,
    button(t("handEnd"), () => void endHandListing(), "button ghost"),
  ]);
}

function optionSelect<T extends string>(
  id: string,
  label: string,
  options: readonly T[],
  selected: T,
  messagePrefix: string,
  onSelect: (value: T) => void,
  lockedOptions: readonly T[] = [],
): HTMLElement {
  const select = element(
    "select",
    { attrs: { id, "aria-describedby": `${id}-hint` } },
    options.map((option) =>
      element("option", {
        text: lockedOptions.includes(option) ? t(`${messagePrefix}_${option}_locked`) : t(`${messagePrefix}_${option}`),
        attrs: { value: option, ...(lockedOptions.includes(option) && option !== selected ? { disabled: "" } : {}) },
      }),
    ),
  );
  select.value = selected;
  select.addEventListener("change", () => onSelect(select.value as T));
  return element("div", { className: "field" }, [
    element("label", { text: label, attrs: { for: id } }),
    select,
    element("span", { className: "hint", text: t(`${messagePrefix}_${selected}_hint`), attrs: { id: `${id}-hint` } }),
  ]);
}

function renderOptions(): HTMLElement {
  const collectionSelect = element("select", { attrs: { id: "collection" } }, [
    element("option", { text: t("allCollections"), attrs: { value: ALL_COLLECTIONS_OPTION } }),
    ...state.collections.map((collection) =>
      element("option", { text: collection.name, attrs: { value: collection.id } }),
    ),
  ]);
  collectionSelect.value = state.collectionId;
  collectionSelect.addEventListener("change", () => {
    state.collectionId = collectionSelect.value;
    void saveSelectedCollection(collectionSelect.value);
    void showStoredListings();
  });
  const isBelowCsvImportLevel =
    state.sellerLevel != null && state.sellerLevel < TCGPLAYER_CSV_IMPORT_MIN_SELLER_LEVEL;
  return element("section", { className: "card stack", attrs: { "aria-labelledby": "options-title" } }, [
    element("h2", { text: t("optionsTitle"), attrs: { id: "options-title" } }),
    element("div", { className: "field" }, [
      element("label", { text: t("collectionLabel"), attrs: { for: "collection" } }),
      collectionSelect,
    ]),
    optionSelect("mode", t("modeLegend"), TCGPLAYER_SYNC_MODES, state.mode, "mode", (mode) => {
      void saveMode(mode);
      update({ mode, notice: null });
    }),
    optionSelect(
      "listingMethod",
      t("methodLegend"),
      TCGPLAYER_LISTING_METHODS,
      state.listingMethod,
      "method",
      (listingMethod) => {
        void saveListingMethod(listingMethod);
        update({ listingMethod, notice: null });
      },
      isBelowCsvImportLevel ? ["csvImport"] : [],
    ),
  ]);
}

function stat(label: string, value: number): HTMLElement {
  return element("div", { className: "stat" }, [
    element("dt", { text: label }),
    element("dd", { text: formatCount(value) }),
  ]);
}

function renderFreshness(): HTMLElement {
  return element("div", { className: "freshness" }, [
    element("span", {
      className: "hint",
      text: state.isRefreshing
        ? t("refreshing")
        : state.listingsFetchedAt
          ? t("updatedAgo", formatTimeAgo(state.listingsFetchedAt, new Date()))
          : "",
    }),
    element("button", {
      className: "button link",
      text: t("refresh"),
      attrs: { type: "button", ...(state.isRefreshing ? { disabled: "" } : {}) },
      onClick: () => void refreshListings(),
    }),
  ]);
}

function startButtonLabel(plan: TcgplayerSyncPlan): string {
  return state.mode === "listAndPrice" && plan.newCopyCount > 0
    ? t("startListCards", formatCount(plan.newCopyCount))
    : t("startUpdatePrices", formatCount(plan.priceUpdateCount));
}

function renderListingLimit(plan: TcgplayerSyncPlan): HTMLElement | null {
  if (state.mode !== "listAndPrice" || !state.recentlyListedBatches) return null;
  const limitStatus = listingLimitStatus(state.recentlyListedBatches, state.sellerLevel, new Date());
  if (limitStatus.limit == null || limitStatus.sellerLevel == null || limitStatus.remainingQuantity == null) return null;
  const isOverLimit = plan.newCopyCount > limitStatus.remainingQuantity;
  return element("p", { className: isOverLimit ? "limit limit-warning" : "limit hint" }, [
    t("handListedInWindowWithLimit", [
      formatCount(limitStatus.listedQuantity),
      formatCount(limitStatus.limit),
      formatCount(limitStatus.sellerLevel),
    ]),
    isOverLimit
      ? ` ${t("limitWarning", [formatCount(plan.newCopyCount), formatCount(limitStatus.remainingQuantity)])}`
      : null,
  ]);
}

function renderSummary(plan: TcgplayerSyncPlan): HTMLElement {
  const warnings = [
    plan.unmatchedCopyCount > 0 ? t("warningUnmatched", formatCount(plan.unmatchedCopyCount)) : null,
    plan.missingPriceCount > 0 ? t("warningMissingPrice", formatCount(plan.missingPriceCount)) : null,
    plan.mixedPriceCount > 0 ? t("warningMixedPrices", formatCount(plan.mixedPriceCount)) : null,
  ].filter((warning): warning is string => warning != null);
  const hasWork = plan.rows.length > 0;
  return element("section", { className: "card stack", attrs: { "aria-labelledby": "plan-title" } }, [
    element("h2", { text: hasWork ? t("planTitle") : t("caughtUpTitle"), attrs: { id: "plan-title" } }),
    hasWork
      ? element("dl", { className: "stats" }, [
          state.mode === "listAndPrice" ? stat(t("statNewCopies"), plan.newCopyCount) : null,
          stat(t("statPrices"), plan.priceUpdateCount),
        ])
      : element("p", {
          className: "muted",
          text: t(state.mode === "changedPrices" ? "nothingChanged" : "nothingToSend"),
        }),
    hasWork ? renderListingLimit(plan) : null,
    hasWork
      ? button(
          startButtonLabel(plan),
          () => void (state.listingMethod === "csvImport" ? sendToTcgplayer(plan) : startHandListing(plan)),
          "button primary cta",
        )
      : null,
    hasWork ? element("p", { className: "hint", text: t(`sendHint_${state.listingMethod}`) }) : null,
    hasWork && state.listingMethod === "csvImport"
      ? button(t("downloadCsv"), () => downloadCsv(pendingSyncFrom(plan, state.mode)), "button link")
      : null,
    warnings.length > 0
      ? element("ul", { className: "warnings" }, warnings.map((warning) => element("li", { text: warning })))
      : null,
    plan.missingPriceCount > 0
      ? button(t("openPricingRules"), () => openMault(MAULT_PRICING_SETTINGS_PATH), "button link")
      : null,
    renderFreshness(),
  ]);
}

function renderPreview(plan: TcgplayerSyncPlan): HTMLElement | null {
  if (plan.rows.length === 0) return null;
  const preview = plan.rows.slice(0, PREVIEW_ROW_LIMIT);
  const details = element("details", { className: "card preview-details" }, [
    element("summary", { text: t("previewToggle", formatCount(plan.rows.length)) }),
    element("ul", { className: "preview", attrs: { "aria-label": t("previewLabel") } }, [
      ...preview.map((listing) =>
        element("li", { className: "row" }, [
          element("span", { className: "row-main" }, [
            element("span", { className: "row-name", text: listing.product_name }),
            element("span", { className: "hint", text: `${listing.set_name} · ${listing.condition}` }),
          ]),
          element("span", { className: "row-side" }, [
            state.mode === "listAndPrice" && listing.unlisted_quantity > 0
              ? element("span", { className: "badge", text: t("addQuantity", formatCount(listing.unlisted_quantity)) })
              : null,
            element("span", { className: "row-prices" }, [
              element("span", { className: "price", text: t("listingPrice", formatUsdOrDash(listing.price)) }),
              element("span", { className: "hint", text: t("marketPrice", formatUsdOrDash(listing.market_price)) }),
            ]),
          ]),
        ]),
      ),
      plan.rows.length > preview.length
        ? element("li", { className: "hint more", text: t("previewMore", formatCount(plan.rows.length - preview.length)) })
        : null,
    ]),
  ]);
  details.open = isPreviewOpen;
  details.addEventListener("toggle", () => {
    isPreviewOpen = details.open;
  });
  return details;
}

async function markStockRemoved(rows: MarketplaceStockRemovalRow[]) {
  const connection = state.connection;
  if (!connection || rows.length === 0) return;
  update({ isMarkingStockRemoved: true, error: null, notice: null });
  try {
    await markTcgplayerStockRemoved(
      connection,
      rows.flatMap((row) => row.removal_ids),
    );
    update({
      stockRemovals: (state.stockRemovals ?? []).filter((row) => !rows.includes(row)),
      isMarkingStockRemoved: false,
      notice: t("stockRemovedNotice", formatCount(rows.reduce((sum, row) => sum + row.quantity, 0))),
    });
  } catch (error) {
    update({ error: errorMessage(error), isMarkingStockRemoved: false });
  }
}

function stockRemovalDetails(row: MarketplaceStockRemovalRow): string {
  return [
    row.set_name,
    row.collector_number ? `#${row.collector_number}` : null,
    row.condition,
    row.is_foil ? t("stockRemovalFoil") : null,
    row.language?.toUpperCase() ?? null,
    t(row.reason === "held" ? "stockRemovalReasonHeld" : "stockRemovalReasonRemoved"),
  ]
    .filter(Boolean)
    .join(" · ");
}

function renderStockRemovals(): HTMLElement | null {
  const rows = state.stockRemovals;
  if (!rows || rows.length === 0) return null;
  const shown = rows.slice(0, PREVIEW_ROW_LIMIT);
  const disabled = state.isMarkingStockRemoved ? { disabled: "" } : {};
  return element("section", { className: "card stack", attrs: { "aria-labelledby": "stock-removals-heading" } }, [
    element("h2", { text: t("stockRemovalsTitle"), attrs: { id: "stock-removals-heading" } }),
    element("p", { className: "hint", text: t("stockRemovalsDescription") }),
    element("ul", { className: "preview", attrs: { "aria-label": t("stockRemovalsTitle") } }, [
      ...shown.map((row) =>
        element("li", { className: "row" }, [
          element("span", { className: "row-main" }, [
            element("span", { className: "row-name", text: row.name }),
            element("span", { className: "hint", text: stockRemovalDetails(row) }),
          ]),
          element("span", { className: "row-side" }, [
            element("span", { className: "badge", text: t("stockRemovalQuantity", formatCount(row.quantity)) }),
            row.seller_listing_url
              ? element("a", {
                  className: "button link",
                  text: t("stockRemovalOpen"),
                  attrs: {
                    href: row.seller_listing_url,
                    target: "_blank",
                    rel: "noreferrer",
                    "aria-label": t("stockRemovalOpenLabel", row.name),
                  },
                })
              : null,
            element("button", {
              className: "button ghost",
              text: t("stockRemovalDone"),
              attrs: { type: "button", "aria-label": t("stockRemovalDoneLabel", row.name), ...disabled },
              onClick: () => void markStockRemoved([row]),
            }),
          ]),
        ]),
      ),
      rows.length > shown.length
        ? element("li", { className: "hint more", text: t("previewMore", formatCount(rows.length - shown.length)) })
        : null,
    ]),
    element("button", {
      className: "button",
      text: t("stockRemovalAllDone"),
      attrs: { type: "button", ...disabled },
      onClick: () => void markStockRemoved(rows),
    }),
  ]);
}

function renderPlanSkeleton(): HTMLElement {
  return element("div", { className: "card stack", attrs: { "aria-hidden": "true" } }, [
    element("div", { className: "skeleton skeleton-title" }),
    element("div", { className: "stats" }, [
      element("div", { className: "skeleton skeleton-stat" }),
      element("div", { className: "skeleton skeleton-stat" }),
    ]),
    element("div", { className: "skeleton skeleton-actions" }),
    element("div", { className: "skeleton skeleton-title" }),
  ]);
}

function renderFooter(): HTMLElement {
  return element("footer", { className: "footer" }, [
    element("span", { className: "hint", text: t("connected") }),
    button(t("disconnect"), () => void disconnect(), "button ghost"),
  ]);
}

function renderConnected(): HTMLElement {
  if (state.handListing) {
    return element("div", { className: "stack" }, [renderHandListing(state.handListing), renderFooter()]);
  }
  if (state.pendingSync) {
    return element("div", { className: "stack" }, [renderPendingSync(state.pendingSync), renderFooter()]);
  }
  const plan = currentPlan();
  return element("div", { className: "stack" }, [
    renderStockRemovals(),
    state.isLoading ? renderPlanSkeleton() : plan ? renderSummary(plan) : null,
    renderOptions(),
    !state.isLoading && plan ? renderPreview(plan) : null,
    renderFooter(),
  ]);
}

function announcement(): string {
  if (state.error || state.notice) return [state.error, state.notice].filter(Boolean).join(" ");
  if (state.isLoading) return t("loading");
  return state.isRefreshing ? t("refreshing") : "";
}

function render() {
  replaceChildrenKeepingFocus(app, () =>
    app.replaceChildren(
      header(),
      messages() ?? "",
      state.connection ? renderConnected() : state.isLoading ? "" : renderConnect(),
    ),
  );
  announce(announcer, announcement());
}

void (async () => {
  document.documentElement.lang = t("languageCode");
  document.title = t("extensionName");
  const [connection, pendingSync, handListing, collectionId, mode, listingMethod, collections, sellerLevel, panelCache] = await Promise.all([
    loadConnection(),
    loadPendingSync(),
    loadHandListing(),
    loadSelectedCollection(),
    loadMode(),
    loadListingMethod(),
    loadCachedCollections(),
    loadSellerLevel(),
    loadCachedPanelData(),
  ]);
  Object.assign(state, {
    connection,
    pendingSync,
    handListing,
    collectionId,
    mode,
    listingMethod,
    sellerLevel,
    recentlyListedBatches: panelCache?.recentlyListedBatches ?? null,
  });
  if (!connection) {
    update({ isLoading: false });
    return;
  }
  if (!collections) {
    await refreshListings();
    return;
  }
  Object.assign(state, { collections, collectionId: selectableCollectionId(collections, collectionId) });
  await showStoredListings();
})();
