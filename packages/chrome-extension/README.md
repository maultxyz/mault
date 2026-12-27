# Mault Pricing Tool

Chrome extension (Manifest V3) that lists Mault inventory on TCGplayer and updates prices from your Mault pricing rules.

## Try it

```bash
pnpm --filter @magic-vault/chrome-extension build
```

1. In Chrome, open `chrome://extensions`, turn on Developer mode and choose **Load unpacked**.
2. Pick `packages/chrome-extension/dist`.
3. Open the extension and connect it with a Mault API key (Settings > Integrations). Use a read and write key so it can record which cards were sent.

The extension only talks to hosted Mault (`https://mault.xyz`): there is no address setting. For development against another server, build with `MAULT_EXTENSION_DEV_URL=http://localhost:5173 pnpm --filter @magic-vault/chrome-extension build`; that build must never be published to our store listing.

To use it with your own server, build it the same way with your server's address and load `dist` unpacked.

## Release

Run **Chrome Extension Release** (`.github/workflows/chrome-extension-release.yml`) from master by hand. It tests and builds the extension, bumps the version in `package.json` and `static/manifest.json`, commits and tags `chrome-extension-vX.Y.Z` and attaches `mault-pricing-tool-X.Y.Z.zip` to that GitHub release. Upload the zip in the Chrome Web Store Developer Dashboard (Package > Upload new package) to submit it for review. A rollback (`rollback_tag`) rebuilds an older tag under the next version, since the store never takes a lower one.

## How a sync works

1. The popup loads `GET /api/v1/tcgplayer/listings`. This is the inventory you marked Ready to list in Mault (Buy and sell), plus copies already listed so their prices stay in step, grouped by TCGplayer SKU and priced by your pricing rules, with a count of copies not sent yet.
2. **Send to TCGplayer** builds a TCGplayer import CSV and opens the seller portal. The panel on TCGplayer attaches the file to the CSV import's file field. You finish the import on TCGplayer.
3. When TCGplayer is done, confirm in the panel or the popup. The extension then calls `POST /api/v1/tcgplayer/listings/listed`, so those copies aren't added again.

"Only update prices" sends every SKU with a quantity change of 0, so TCGplayer updates the prices of existing listings without changing quantities.

## Sellers below Level 4

TCGplayer's CSV import needs seller Level 4. The popup opens on what's ready (cards to list, prices to update, the 24-hour listing count) with one start button; while a listing or import is in progress it shows only that, with Continue. Under Options, "How to list" offers two methods for any level (CSV import is disabled when the seller portal reports a level below 4):

The panel on TCGplayer is a bar docked to the bottom of the page. It reserves its own height at the end of the page so it never permanently covers TCGplayer's form, keeps one primary action visible, and puts the rest (mark as listed, stop listing, the card list, hide panel) under **More**. Hidden, it shrinks to a small button, and comes back by itself for errors.

- **One card at a time, by hand:** the bar walks through each SKU, opens its seller portal product page and shows the price and quantity to enter. **More > Mark as listed** marks that SKU's copies as sent in Mault right away.
- **One card at a time, filled in for you:** same, but the product page fills itself on open (finding the row for the card's condition and its text price and quantity fields). The seller checks the values and presses **Save and next**, which fills again (starting from the page's original quantity, so copies are never added twice) and clicks TCGplayer's Save. It saves only when both price and quantity were filled; otherwise the panel says what's missing and the seller finishes by hand.
- **Run automatically:** in the filled-in mode the bar can save card after card by itself: it fills the page, waits a moment, clicks Save, marks the card listed after TCGplayer's redirect and opens the next one. **Pause** (or Alt+Shift+A) stops it before the next save. It pauses itself when a row or field can't be filled, the daily limit is reached, a save fails or a card has no product page, and it only runs in the tab where it was started.
- **Keyboard shortcuts:** Chrome extension commands, so they work wherever focus is and can be changed at `chrome://extensions/shortcuts`: Alt+Shift+S runs the bar's primary action (Save and next, or Open card), Alt+Shift+K skips the card, Alt+Shift+A starts or pauses automatic listing, Alt+Shift+H hides or shows the bar. The bar shows the keys currently assigned next to each button.
- **Daily listing limit:** the extension reads "Seller Level" from any seller portal page that shows it and counts copies Mault marked listed in the last 24 hours (`GET /v1/tcgplayer/listings/recently-listed`, so it survives restarting a listing and covers other browsers; listings made outside Mault and copies deleted since aren't counted). Level 1 allows 100 copies and Level 2 allows 500; Save and next refuses a card that would pass the limit.
- **Moving on after Save (both checklists):** clicking TCGplayer's Save on the current card's product page remembers that card. When TCGplayer redirects to the catalog with that `productId` within two minutes, the card is marked listed and the next card's product page opens. A failed save shows TCGplayer's alert and stays on the product page, so nothing is marked.
