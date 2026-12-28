import type { TcgplayerHandListingItem, TcgplayerRecentlyListed } from "@magic-vault/shared";
import { autofillListing, clickTcgplayerSave } from "./lib/autofill";
import { BANNER_STYLES } from "./lib/banner-styles";
import {
  AUTOFILL_WAIT_FOR_ROWS_MS,
  AUTO_RUN_TAB_TOKEN_KEY,
  AUTO_SAVE_DELAY_MS,
  TCGPLAYER_PRODUCT_PAGES_URL_PREFIX,
  BANNER_ANNOUNCER_ID,
  BANNER_HOST_ID,
  MESSAGE_TYPES,
  PAGE_POLL_INTERVAL_MS,
  PANEL_COMMANDS,
  PANEL_LOGO_PATH,
  PANEL_PAGE_CLEARANCE_PX,
  SAVE_REDIRECT_GRACE_MS,
  SAVE_REDIRECT_MAX_WAIT_MS,
  SAVE_START_WAIT_MS,
  STATUS_TONE_ICONS,
  STORAGE_KEYS,
  TCGPLAYER_SAVE_BUTTON_SELECTOR,
} from "./lib/constants";
import { announce, button, element, replaceChildrenKeepingFocus } from "./lib/dom";
import { attachCsvToPage, downloadCsv } from "./lib/file-input";
import {
  handListingDoneCount,
  isHandListingFinished,
  isProductManagePageFor,
  savedItemIndex,
  tcgplayerProductManageUrl,
  withItemStatus,
} from "./lib/hand-listing";
import { formatCount, formatUsd, formatUsdOrDash, formatWeekdayTime, t } from "./lib/i18n";
import type {
  AttachResult,
  AutofillResult,
  ElementChild,
  ExtensionMessage,
  HandListing,
  ListingLimitStatus,
  MessageResult,
  PanelCommand,
  PanelShortcuts,
  PanelStatusTone,
  PendingSync,
  RecentlyListedResult,
} from "./lib/interfaces";
import { listingLimitStatus, sellerLevelFromPageText, wouldPassListingLimit } from "./lib/listing-limit";
import {
  clearHandListing,
  loadCachedPanelData,
  loadHandListing,
  loadPanelCollapsed,
  loadPendingSync,
  loadSellerLevel,
  saveCachedPanelData,
  saveHandListing,
  savePanelCollapsed,
  savePendingSync,
  saveSellerLevel,
} from "./lib/storage";

let status: { text: string; tone: PanelStatusTone; isWorking?: boolean } | null = null;
let isBusy = false;
let isLoadingRecentlyListed = false;
let shortcuts: PanelShortcuts = {};
let recentlyListedBatches:TcgplayerRecentlyListed["batches"] | null = null;

function attachMessage(result: AttachResult): string {
  if (result.ok) return t("bannerAttached");
  return result.reason === "severalFileInputs" ? t("bannerSeveralInputs") : t("bannerNoInput");
}

async function attach(): Promise<AttachResult> {
  const pendingSync = await loadPendingSync();
  if (!pendingSync) return { ok: false, reason: "noPendingSync" };
  const result = attachCsvToPage(pendingSync);
  if (result.ok) await savePendingSync({ ...pendingSync, isAttached: true });
  status = { text: attachMessage(result), tone: result.ok ? "success" : "info" };
  await render();
  return result;
}

async function confirmImport() {
  const result = (await chrome.runtime.sendMessage({ type: MESSAGE_TYPES.markListed })) as MessageResult;
  status = result.ok
    ? { text: t("bannerMarked", formatCount(result.count ?? 0)), tone: "success" }
    : { text: result.error ?? t("errorGeneric"), tone: "error" };
  await render();
}

async function discard() {
  await chrome.runtime.sendMessage({ type: MESSAGE_TYPES.discardPendingSync });
  status = null;
  await render();
}

function autofillMessage(result: AutofillResult, item: TcgplayerHandListingItem): string {
  if (!result.ok) return result.reason === "conditionNotFound" ? t("autofillNoCondition", item.condition) : t("autofillNoPriceField");
  if (item.quantityToAdd > 0 && !result.filledQuantity) return t("autofillPriceOnly", formatCount(item.quantityToAdd));
  return t("autofillDone");
}

function autoRunTabToken(): string | null {
  try {
    return sessionStorage.getItem(AUTO_RUN_TAB_TOKEN_KEY);
  } catch {
    return null;
  }
}

function isAutoRunningInThisTab(handListing: HandListing | null): boolean {
  return !!handListing?.autoRunToken && handListing.autoRunToken === autoRunTabToken();
}

async function pauseAutoListing(reason: string | null) {
  const handListing = await loadHandListing();
  if (!handListing?.autoRunToken) return;
  if (reason) status = { text: reason, tone: "error" };
  await saveHandListing({ ...handListing, autoRunToken: null });
}

async function startAutoListing() {
  const handListing = await loadHandListing();
  if (!handListing || handListing.method !== "autofill") return;
  const autoRunToken = crypto.randomUUID();
  try {
    sessionStorage.setItem(AUTO_RUN_TAB_TOKEN_KEY, autoRunToken);
  } catch {
    status = { text: t("autoUnavailable"), tone: "error" };
    await render();
    return;
  }
  status = null;
  await saveHandListing({ ...handListing, autoRunToken });
  await continueAutoListing();
}

async function toggleAutoListing() {
  const handListing = await loadHandListing();
  if (!handListing?.autoRunToken) {
    await startAutoListing();
    return;
  }
  status = { text: t("autoPaused"), tone: "info" };
  await pauseAutoListing(null);
}

async function continueAutoListing() {
  const handListing = await loadHandListing();
  if (!handListing || !isAutoRunningInThisTab(handListing) || isBusy) return;
  if (!location.href.startsWith(TCGPLAYER_PRODUCT_PAGES_URL_PREFIX)) return;
  if (isHandListingFinished(handListing.items)) {
    await pauseAutoListing(null);
    return;
  }
  const item = handListing.items[handListing.currentIndex];
  if (!item.productId) {
    await pauseAutoListing(t("autoPausedNoProduct"));
    return;
  }
  if (!isProductManagePageFor(item, location.href)) {
    await openCurrentItem(null);
    return;
  }
  const filled = await waitForValue(() => {
    const result = autofillListing(item);
    return result.ok ? result : null;
  }, AUTOFILL_WAIT_FOR_ROWS_MS);
  if (!filled || (item.quantityToAdd > 0 && !filled.filledQuantity)) {
    await pauseAutoListing(autofillMessage(filled ?? autofillListing(item), item));
    return;
  }
  status = { text: t("autoSavingSoon"), tone: "info", isWorking: true };
  await render();
  await new Promise((resolve) => setTimeout(resolve, AUTO_SAVE_DELAY_MS));
  if (!isAutoRunningInThisTab(await loadHandListing())) return;
  await fillInAndSave(item);
}

function fillInResult(result: AutofillResult, item: TcgplayerHandListingItem) {
  status = { text: autofillMessage(result, item), tone: result.ok ? "success" : "info" };
  void render();
}

async function refreshRecentlyListed() {
  const result = (await chrome.runtime.sendMessage({ type: MESSAGE_TYPES.loadRecentlyListed })) as
    | RecentlyListedResult
    | undefined;
  recentlyListedBatches = result?.recentlyListed?.batches ?? null;
  isLoadingRecentlyListed = false;
  await saveCachedPanelData({ shortcuts, recentlyListedBatches });
}

async function loadListingLimitStatus(): Promise<ListingLimitStatus | null> {
  if (!recentlyListedBatches) return null;
  return listingLimitStatus(recentlyListedBatches, await loadSellerLevel(), new Date());
}

function overListingLimitMessage(limitStatus: ListingLimitStatus): string {
  return t("handOverListingLimit", [
    formatCount(limitStatus.sellerLevel ?? 0),
    formatCount(limitStatus.limit ?? 0),
    formatCount(limitStatus.remainingQuantity ?? 0),
    formatWeekdayTime(limitStatus.nextCapacityAt ?? new Date().toISOString()),
  ]);
}

async function fillInAndSave(item: TcgplayerHandListingItem) {
  const result = autofillListing(item);
  const isFullyFilled = result.ok && (item.quantityToAdd === 0 || result.filledQuantity);
  if (!isFullyFilled) {
    fillInResult(result, item);
    await pauseAutoListing(null);
    return;
  }
  isBusy = true;
  status = { text: t("handSaving"), tone: "info", isWorking: true };
  await render();
  await refreshRecentlyListed();
  const limitStatus = await loadListingLimitStatus();
  if (limitStatus && wouldPassListingLimit(limitStatus, item.quantityToAdd)) {
    isBusy = false;
    status = { text: overListingLimitMessage(limitStatus), tone: "error" };
    await pauseAutoListing(null);
    await render();
    return;
  }
  await rememberSaveClick();
  if (!clickTcgplayerSave()) {
    isBusy = false;
    status = { text: t("handSaveButtonNotFound"), tone: "info" };
    await pauseAutoListing(null);
    await render();
    return;
  }
  await releaseBarWhenSaveStaysOnPage();
}

async function releaseBarWhenSaveStaysOnPage() {
  const saveButton = document.querySelector<HTMLInputElement>(TCGPLAYER_SAVE_BUTTON_SELECTOR);
  await waitForValue(() => (saveButton?.disabled ? true : null), SAVE_START_WAIT_MS);
  await waitForValue(() => (saveButton?.disabled ? null : true), SAVE_REDIRECT_MAX_WAIT_MS);
  await new Promise((resolve) => setTimeout(resolve, SAVE_REDIRECT_GRACE_MS));
  isBusy = false;
  status = { text: t("handSaveFailed"), tone: "error" };
  await pauseAutoListing(null);
  await render();
}

async function markItemListed(itemIndex: number): Promise<boolean> {
  isBusy = true;
  status = { text: t("handMarkingListed"), tone: "info", isWorking: true };
  await render();
  const result = (await chrome.runtime.sendMessage({
    type: MESSAGE_TYPES.markHandListingItemListed,
    itemIndex,
  })) as MessageResult;
  if (result.ok) {
    void refreshRecentlyListed().then(render);
    return true;
  }
  isBusy = false;
  status = { text: result.error ?? t("errorGeneric"), tone: "error" };
  await pauseAutoListing(null);
  await render();
  return false;
}

function waitForValue<T>(readValue: () => T | null, timeoutMs: number): Promise<T | null> {
  const startedAt = Date.now();
  return new Promise((resolve) => {
    const check = () => {
      const value = readValue();
      if (value != null || Date.now() - startedAt >= timeoutMs) resolve(value);
      else setTimeout(check, PAGE_POLL_INTERVAL_MS);
    };
    check();
  });
}

function fillsProductPageOnLoad(handListing: HandListing): boolean {
  const item = handListing.items[handListing.currentIndex];
  return handListing.method === "autofill" && item?.status === "todo" && isProductManagePageFor(item, location.href);
}

async function autofillWhenProductPageLoads(handListing: HandListing) {
  const item = handListing.items[handListing.currentIndex];
  if (!fillsProductPageOnLoad(handListing)) return;
  const filled = await waitForValue(() => {
    const result = autofillListing(item);
    return result.ok ? result : null;
  }, AUTOFILL_WAIT_FOR_ROWS_MS);
  fillInResult(filled ?? autofillListing(item), item);
}

async function rememberSaveClick() {
  const handListing = await loadHandListing();
  const item = handListing?.items[handListing.currentIndex];
  if (!handListing || item?.status !== "todo" || !isProductManagePageFor(item, location.href)) return;
  await saveHandListing({
    ...handListing,
    savingItemIndex: handListing.currentIndex,
    savingStartedAt: new Date().toISOString(),
  });
}

async function openNextItemAfterSave(handListing: HandListing) {
  const itemIndex = savedItemIndex(handListing, location.href, new Date());
  if (itemIndex == null) return;
  if (!(await markItemListed(itemIndex))) return;
  await openCurrentItem(t("handOpeningNext"));
}

async function openCurrentItem(openingMessage: string | null) {
  const handListing = await loadHandListing();
  const item = handListing && !isHandListingFinished(handListing.items) ? handListing.items[handListing.currentIndex] : null;
  if (!item?.productId || isProductManagePageFor(item, location.href)) {
    isBusy = false;
    status = null;
    await render();
    return;
  }
  isBusy = true;
  status = { text: openingMessage ?? t("handOpeningCard"), tone: openingMessage ? "success" : "info", isWorking: true };
  await render();
  location.assign(tcgplayerProductManageUrl(item));
}

async function skipItem(handListing: HandListing, itemIndex: number) {
  isBusy = true;
  await updateHandListing(withItemStatus(handListing, itemIndex, "skipped"));
  await openCurrentItem(null);
}

async function markItemListedAndOpenNext(itemIndex: number) {
  if (await markItemListed(itemIndex)) await openCurrentItem(null);
}

async function updateHandListing(handListing: HandListing) {
  status = null;
  await saveHandListing(handListing);
}

async function endHandListing() {
  status = null;
  await clearHandListing();
}

function itemDetails(item: TcgplayerHandListingItem): string {
  return [item.setName, item.number, item.condition].filter(Boolean).join(" · ");
}

function itemAction(item: TcgplayerHandListingItem): string {
  return item.quantityToAdd > 0
    ? t("handItemAction", [formatCount(item.quantityToAdd), formatUsd(item.price)])
    : t("handItemActionPrice", formatUsd(item.price));
}

function statusChip(text: string, tone: PanelStatusTone, isWorking = false): HTMLElement {
  return element(
    "p",
    { className: "status" },
    [
      element("span", { className: `chip chip-${tone}` }, [
        element("span", {
          className: isWorking ? "chip-icon is-spinning" : "chip-icon",
          text: isWorking ? "" : STATUS_TONE_ICONS[tone],
          attrs: { "aria-hidden": "true" },
        }),
        element("span", { text }),
      ]),
    ],
  );
}

function statusLine(): HTMLElement | null {
  return status ? statusChip(status.text, status.tone, status.isWorking) : null;
}

function isStatusChip(child: ElementChild): boolean {
  return child instanceof HTMLElement && child.classList.contains("status");
}

function panel(children: ElementChild[]): HTMLElement {
  return element("section", { className: "panel", attrs: { "aria-labelledby": "mault-banner-title" } }, [
    ...children.filter(isStatusChip),
    element("div", { className: "bar" }, children.filter((child) => !isStatusChip(child))),
  ]);
}

function shortcutButton(label: string, command: PanelCommand, onClick: () => void, className = "button"): HTMLButtonElement {
  const shortcutButtonElement = button(label, onClick, className);
  const shortcut = shortcuts[command];
  if (shortcut) {
    shortcutButtonElement.setAttribute("aria-keyshortcuts", shortcut);
    shortcutButtonElement.title = t("shortcutHint", shortcut);
  }
  return shortcutButtonElement;
}

function lockedWhileBusy<T extends HTMLButtonElement>(actionButton: T, showsSpinner = false): T {
  if (!isBusy) return actionButton;
  actionButton.disabled = true;
  if (showsSpinner) {
    actionButton.classList.add("is-working");
    actionButton.setAttribute("aria-busy", "true");
  }
  return actionButton;
}

function brandBlock(children: ElementChild[]): HTMLElement {
  return element("div", { className: "block brand" }, [
    element("img", {
      className: "logo",
      attrs: { src: chrome.runtime.getURL(PANEL_LOGO_PATH), alt: "", width: "28", height: "28" },
    }),
    element("div", { className: "block" }, children),
  ]);
}

function panelTitle(text: string): HTMLElement {
  return element("h2", { className: "title", text, attrs: { id: "mault-banner-title" } });
}

function shortcutList(): HTMLElement | null {
  const rows = [
    { command: PANEL_COMMANDS.primaryAction, label: t("handSaveAndNext") },
    { command: PANEL_COMMANDS.skipCard, label: t("handSkip") },
    { command: PANEL_COMMANDS.toggleAuto, label: t("autoStart") },
    { command: PANEL_COMMANDS.togglePanel, label: t("panelHide") },
  ].filter((row) => shortcuts[row.command]);
  if (rows.length === 0) return null;
  return element("div", {}, [
    element("p", { className: "menu-heading", text: t("shortcutsHeading") }),
    element(
      "dl",
      { className: "shortcut-list" },
      rows.map((row) =>
        element("div", { className: "shortcut-row" }, [
          element("dt", { text: row.label }),
          element("dd", {}, [element("kbd", { className: "kbd", text: shortcuts[row.command] ?? "" })]),
        ]),
      ),
    ),
  ]);
}

function moreMenu(children: ElementChild[]): HTMLElement {
  const details = element("details", { className: "menu" }, [
    element("summary", { className: "button", text: t("panelMore") }),
    element("div", { className: "menu-body" }, [
      ...children,
      shortcutButton(t("panelHide"), PANEL_COMMANDS.togglePanel, () => void savePanelCollapsed(true), "menu-item"),
      shortcutList(),
    ]),
  ]);
  details.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !details.open) return;
    details.open = false;
    details.querySelector("summary")?.focus();
  });
  return details;
}

function statusOrGuidance(guidance: string | null): HTMLElement | null {
  return statusLine() ?? (guidance ? statusChip(guidance, "info") : null);
}

function currentItemBlocks(handListing: HandListing): ElementChild[] {
  const index = handListing.currentIndex;
  const item = handListing.items[index];
  const isOnProductPage = isProductManagePageFor(item, location.href);
  const guidance = !isOnProductPage
    ? t("handGuideOpen")
    : handListing.method === "checklist"
      ? t("handGuideChecklist")
      : null;
  return [
    element("div", { className: "block divided" }, [
      element("p", { className: "item-name", text: item.productName }),
      element("p", { className: "text", text: itemDetails(item) }),
    ]),
    element("div", { className: "block divided" }, [
      element("p", { className: "item-action", text: itemAction(item) }),
      element("p", { className: "text", text: t("marketPrice", formatUsdOrDash(item.marketPrice)) }),
    ]),
    statusOrGuidance(guidance),
    element("div", { className: "actions" }, [
      isOnProductPage
        ? null
        : lockedWhileBusy(
            shortcutButton(
              t("handOpenProduct"),
              PANEL_COMMANDS.primaryAction,
              () => void openCurrentItem(null),
              "button primary",
            ),
            true,
          ),
      handListing.method === "autofill" && isOnProductPage && !handListing.autoRunToken
        ? lockedWhileBusy(
            shortcutButton(t("handSaveAndNext"), PANEL_COMMANDS.primaryAction, () => void fillInAndSave(item), "button primary"),
            true,
          )
        : null,
      handListing.method === "autofill"
        ? handListing.autoRunToken
          ? shortcutButton(t("autoPause"), PANEL_COMMANDS.toggleAuto, () => void toggleAutoListing(), "button primary")
          : lockedWhileBusy(
              shortcutButton(t("autoStart"), PANEL_COMMANDS.toggleAuto, () => void toggleAutoListing()),
            )
        : null,
      lockedWhileBusy(shortcutButton(t("handSkip"), PANEL_COMMANDS.skipCard, () => void skipItem(handListing, index))),
      moreMenu([
        lockedWhileBusy(
          button(
            item.cardIdsToMarkListed.length > 0 ? t("handMarkListed") : t("handMarkDone"),
            () => void markItemListedAndOpenNext(index),
            "menu-item",
          ),
        ),
        button(t("handEnd"), () => void endHandListing(), "menu-item"),
        itemList(handListing),
      ]),
    ]),
  ];
}

function itemStatusText(item: TcgplayerHandListingItem): string {
  if (item.status === "listed") return t("handStatusListed");
  if (item.status === "skipped") return t("handStatusSkipped");
  return t("handStatusTodo");
}

function itemList(handListing: HandListing): HTMLElement {
  return element("div", {}, [
    element("p", { className: "menu-heading", text: t("handAllItems", formatCount(handListing.items.length)) }),
    element(
      "ol",
      { className: "item-list" },
      handListing.items.map((item, index) =>
        element("li", {}, [
          element("button", {
            className: `item-row${index === handListing.currentIndex ? " is-current" : ""}`,
            attrs: {
              type: "button",
              ...(index === handListing.currentIndex ? { "aria-current": "true" } : {}),
            },
            onClick: () => void updateHandListing({ ...handListing, currentIndex: index }),
          }, [
            element("span", { className: "item-row-name", text: `${item.productName} (${item.condition})` }),
            element("span", { className: `item-row-status status-${item.status}`, text: itemStatusText(item) }),
          ]),
        ]),
      ),
    ),
  ]);
}

function listingLimitText(limitStatus: ListingLimitStatus): string {
  if (limitStatus.limit == null || limitStatus.sellerLevel == null) {
    return t("handListedShort", formatCount(limitStatus.listedQuantity));
  }
  return t("handListedShortWithLimit", [formatCount(limitStatus.listedQuantity), formatCount(limitStatus.limit)]);
}

function handListingBody(handListing: HandListing, limitStatus: ListingLimitStatus | null): HTMLElement {
  const doneCount = handListingDoneCount(handListing.items);
  const showsListingLimit = handListing.mode === "listAndPrice";
  const progressBlock = brandBlock([
    panelTitle(t("handTitle")),
    element("progress", {
      attrs: { max: String(handListing.items.length), value: String(doneCount), "aria-label": t("handProgressLabel") },
    }),
    element("p", { className: "text" }, [
      t("handProgress", [formatCount(doneCount), formatCount(handListing.items.length)]),
      showsListingLimit && limitStatus ? ` · ${listingLimitText(limitStatus)}` : null,
      showsListingLimit && !limitStatus && isLoadingRecentlyListed
        ? element("span", { className: "skeleton skeleton-text", attrs: { "aria-hidden": "true" } })
        : null,
    ]),
  ]);
  if (isHandListingFinished(handListing.items)) {
    return panel([
      progressBlock,
      statusChip(t("handFinished"), "success", true),
      element("div", { className: "actions" }, [button(t("bannerClose"), () => void endHandListing(), "button primary")]),
    ]);
  }
  return panel([progressBlock, ...currentItemBlocks(handListing)]);
}

function pendingSyncBody(pendingSync: PendingSync): HTMLElement {
  const summary =
    pendingSync.mode === "listAndPrice"
      ? t("bannerSummary", [formatCount(pendingSync.newCopyCount), formatCount(pendingSync.priceUpdateCount)])
      : t("bannerSummaryPrices", formatCount(pendingSync.priceUpdateCount));
  return panel([
    brandBlock([panelTitle(t("bannerTitle")), element("p", { className: "text", text: summary })]),
    statusOrGuidance(pendingSync.isAttached ? t("bannerStepConfirm") : t("bannerStepOpenImport")),
    element("div", { className: "actions" }, [
      button(t("bannerAttach"), () => void attach(), pendingSync.isAttached ? "button" : "button primary"),
      button(
        pendingSync.cardIdsToMarkListed.length > 0
          ? t("bannerConfirm", formatCount(pendingSync.cardIdsToMarkListed.length))
          : t("bannerConfirmPrices"),
        () => void confirmImport(),
        pendingSync.isAttached ? "button primary" : "button",
      ),
      moreMenu([
        element("ol", { className: "steps" }, [
          element("li", { text: t("bannerStepOpenImport") }),
          element("li", { text: t("bannerStepAttach") }),
          element("li", { text: t("bannerStepConfirm") }),
        ]),
        button(t("downloadCsv"), () => downloadCsv(pendingSync), "menu-item"),
        button(t("bannerDiscard"), () => void discard(), "menu-item"),
      ]),
    ]),
  ]);
}

function successBody(): HTMLElement {
  return panel([
    brandBlock([panelTitle(t("extensionName"))]),
    statusChip(status?.text ?? "", "success", true),
    element("div", { className: "actions" }, [
      button(t("bannerClose"), () => {
        status = null;
        void render();
      }),
    ]),
  ]);
}

function collapsedPill(handListing: HandListing | null): HTMLElement {
  const label = handListing
    ? t("panelShowProgress", [formatCount(handListingDoneCount(handListing.items)), formatCount(handListing.items.length)])
    : t("panelShow");
  return element("button", {
    className: "pill",
    text: label,
    attrs: { type: "button" },
    onClick: () => void savePanelCollapsed(false),
  });
}

const panelHeightObserver = new ResizeObserver(([entry]) => {
  const host = document.getElementById(BANNER_HOST_ID);
  if (host) host.style.height = `${entry.target.getBoundingClientRect().height + PANEL_PAGE_CLEARANCE_PX}px`;
});

async function render() {
  const [pendingSync, handListing, limitStatus, isPanelCollapsed] = await Promise.all([
    loadPendingSync(),
    loadHandListing(),
    loadListingLimitStatus(),
    loadPanelCollapsed(),
  ]);
  let host = document.getElementById(BANNER_HOST_ID);
  panelHeightObserver.disconnect();
  if (!handListing && !pendingSync && status?.tone !== "success") {
    host?.remove();
    return;
  }
  if (!host) {
    host = element("div", { attrs: { id: BANNER_HOST_ID, lang: t("languageCode") } });
    host.attachShadow({ mode: "open" }).append(
      element("style", { text: BANNER_STYLES }),
      element("div", { className: "visually-hidden", attrs: { id: BANNER_ANNOUNCER_ID, role: "status" } }),
    );
    document.body.append(host);
  }
  const shadow = host.shadowRoot!;
  const openDetails = shadow.querySelector("details")?.open ?? false;
  const showsPill = isPanelCollapsed && status?.tone !== "error";
  const body = showsPill
    ? collapsedPill(handListing)
    : handListing
      ? handListingBody(handListing, limitStatus)
      : pendingSync
        ? pendingSyncBody(pendingSync)
        : successBody();
  const details = body.querySelector("details");
  if (details) details.open = openDetails;
  replaceChildrenKeepingFocus(shadow, () => {
    shadow.querySelector(".panel, .pill")?.remove();
    shadow.append(body);
  });
  announce(shadow.getElementById(BANNER_ANNOUNCER_ID)!, status?.text ?? "");
  if (showsPill) host.style.height = "0";
  else panelHeightObserver.observe(body);
}

async function runPanelCommand(command: string) {
  if (command === PANEL_COMMANDS.togglePanel) {
    await savePanelCollapsed(!(await loadPanelCollapsed()));
    return;
  }
  if (command === PANEL_COMMANDS.toggleAuto) {
    await toggleAutoListing();
    return;
  }
  const handListing = await loadHandListing();
  if (!handListing || isBusy || isHandListingFinished(handListing.items)) return;
  const index = handListing.currentIndex;
  const item = handListing.items[index];
  if (command === PANEL_COMMANDS.skipCard) {
    await skipItem(handListing, index);
    return;
  }
  if (command !== PANEL_COMMANDS.primaryAction) return;
  if (!isProductManagePageFor(item, location.href)) await openCurrentItem(null);
  else if (handListing.method === "autofill") await fillInAndSave(item);
}

async function refreshShortcuts() {
  const loaded = ((await chrome.runtime.sendMessage({ type: MESSAGE_TYPES.loadShortcuts })) as PanelShortcuts | undefined) ?? {};
  if (JSON.stringify(loaded) === JSON.stringify(shortcuts)) return;
  shortcuts = loaded;
  await saveCachedPanelData({ shortcuts, recentlyListedBatches });
  await render();
}

chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
  if (message.type === MESSAGE_TYPES.runCommand) {
    void runPanelCommand(message.command);
    return false;
  }
  if (message.type !== MESSAGE_TYPES.attachCsv) return false;
  void attach().then(sendResponse);
  return true;
});

chrome.storage.onChanged.addListener((changes) => {
  const rendersOn = [STORAGE_KEYS.pendingSync, STORAGE_KEYS.handListing, STORAGE_KEYS.sellerLevel, STORAGE_KEYS.panelCollapsed];
  if (rendersOn.some((key) => key in changes)) void render();
});

async function rememberSellerLevelFromPage() {
  const sellerLevel = sellerLevelFromPageText(document.body.innerText);
  if (sellerLevel != null && sellerLevel !== (await loadSellerLevel())) await saveSellerLevel(sellerLevel);
}

document.addEventListener(
  "click",
  (event) => {
    if (event.target instanceof Element && event.target.closest(TCGPLAYER_SAVE_BUTTON_SELECTOR)) void rememberSaveClick();
  },
  true,
);

void (async () => {
  await rememberSellerLevelFromPage();
  const [pendingSync, handListing, panelCache] = await Promise.all([
    loadPendingSync(),
    loadHandListing(),
    loadCachedPanelData(),
  ]);
  shortcuts = panelCache?.shortcuts ?? {};
  recentlyListedBatches = panelCache?.recentlyListedBatches ?? null;
  if (pendingSync && !pendingSync.isAttached) {
    await attach();
    return;
  }
  if (handListing && savedItemIndex(handListing, location.href, new Date()) != null) {
    isBusy = true;
    status = { text: t("handMarkingListed"), tone: "info", isWorking: true };
  } else if (handListing && fillsProductPageOnLoad(handListing)) {
    status = { text: t("autofillWorking"), tone: "info", isWorking: true };
  }
  isLoadingRecentlyListed = !!handListing && recentlyListedBatches == null;
  await render();
  void refreshShortcuts();
  if (!handListing) return;
  void refreshRecentlyListed().then(render);
  await openNextItemAfterSave(handListing);
  await autofillWhenProductPageLoads(handListing);
  await continueAutoListing();
})();
