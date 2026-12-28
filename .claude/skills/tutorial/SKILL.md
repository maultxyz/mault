---
name: tutorial
description: Make a captioned tutorial video of part of the web app (desktop and mobile web, English only), or generate the store listing images for the iOS app, Android app and Chrome extension. Use when asked to create, update or re-record a tutorial or how-to video, or to make App Store, Google Play or Chrome Web Store screenshots and graphics.
---

# Tutorial videos

Package: `packages/tutorials`. Playwright drives the real app and saves screencast frames plus a timeline; Remotion turns them into a branded MP4 with an intro card, automatic zoom on each action, a cursor (tap marker on phones), burned-in captions and an outro. No voiceover.

## Keep it cheap

- Do not take screenshots, run the app yourself or browse the UI to "look". Read only the route/component files you need for accessible names and the matching `packages/web/src/locales/en/<namespace>.json` keys.
- Copy `src/tutorials/find-a-card/` as the template. Do not read the rest of the package unless a run fails.
- Do not type-check or build; `pnpm --filter @magic-vault/tutorials test` checks the captions.

## Writing a tutorial

Create `packages/tutorials/src/tutorials/<kebab-name>/`:

- `tutorial.ts`: `export default defineTutorial({ startPath, viewports: ["desktop", "mobile"], async run(tutorial) { ... } })`.
- `captions.json`: `{ "title", "subtitle"?, "steps": { "<key>": "<caption>" } }`. English only: never write German, French or any other caption files. One short sentence per step, no em dashes, written for users (not "click the button with aria-label").

The `tutorial` API (`TutorialContext` in `src/lib/interfaces/tutorial.ts`):

- `tutorial.step("captionKey", async () => { ... })` shows that caption for the step and holds it long enough to read.
- `tutorial.click(locator)`, `tutorial.type(locator, "text", { pressEnterAfterTyping })`, `tutorial.hover(locator)`: animate the cursor, zoom in on the target (`{ zoomsIn: false }` to stay wide), then act. Phones tap.
- `tutorial.press("Escape")`, `tutorial.goto("/app/...")`, `tutorial.zoomOut()` (show the whole screen, e.g. after results load), `tutorial.pause(ms)`.
- `tutorial.ui("namespace:path.to.key", { count })` returns the English web string. Locate elements with it (`page.getByRole("button", { name: tutorial.ui("collections:newCollection") })`) instead of copying labels, so copy changes in the locale files keep scripts working.
- Scanning: every recording has a fake camera and hand scan turned on. `await tutorial.showCardToCamera("Sol Ring")` slides that card (Scryfall image by exact name, MTG only, cached in `out/.card-images`) under the camera; the real scanner then detects, identifies and saves it. `await tutorial.clearCamera()` takes it away before the next card. Press Start scanning first (`scanner:scannerControls.start`), wait for the card to show up in the UI before clearing, and pick cards worth more than the org's buy minimum when offers matter. See `business-intake/tutorial.ts`.
- `prepare(tutorial)` (optional, next to `run`) runs after the page loads but before recording starts; use it to undo leftovers from a failed run (e.g. cancel an open intake) so reruns start clean.
- `tutorial.isMobile` for flows that differ below `md` (use separate caption keys such as `openSearchMobile` when wording differs).
- Wait for data with Playwright locators (`await locator.waitFor()`), never fixed sleeps.

Scanning saves real cards into the active collection: end the tutorial by removing them (cancelling an intake does) or say so in the summary. Prefer flows that change nothing in the demo org. When a tutorial must create data, name it so a rerun does not collide, and say so in the summary.

## Running

```bash
pnpm --filter @magic-vault/tutorials browsers        # once per machine
pnpm --filter @magic-vault/tutorials sign-in         # once, or when the session expires: sign in with the demo account in the opened window
pnpm --filter @magic-vault/tutorials tutorial <name> [--viewport desktop,mobile]
pnpm --filter @magic-vault/tutorials record <name> ...   # recording only
pnpm --filter @magic-vault/tutorials render <name> ...   # re-render saved recordings after style changes
```

Every tutorial and store image records the demo store org "Copper Lantern Games", never a real org. Root `.env` `TUTORIAL_ORG_ID` pins it (the harness writes it into `activeOrgId`, so sign-in needs no org pick). `pnpm --filter @magic-vault/server seed:demo-org --owner-email <demo account> --apply` wipes and rebuilds it with deterministic data (cards, presets with rules, storage, pricing rules, price warnings, picks, sales, buys, trade offers, 120 days of history, every off or per-org feature flag on for it) and prints the id; the org itself is created once in the app under the demo account. `--only-price-warnings --apply` refreshes just the price warnings and wipes nothing. Rerun the seeder before recording when a tutorial left data behind, then clear the API's caches. Write tutorials against the seeded data (`server/src/lib/constants/demo-org.ts`); if a tutorial needs something the seed lacks, add it to the seeder rather than to `prepare()`.

`TUTORIAL_BASE_URL` (root `.env`, default `http://localhost:5173`) picks the app; `pnpm dev` must be running for localhost. Each variant lands in `packages/tutorials/out/<name>/<viewport>/` as `tutorial.mp4`, `captions.vtt`, `transcript.txt` and `poster.jpg`. A failed step leaves `failure.png` there and the error names the step's URL; fix the locator and rerun only that `--viewport`.

Look and timing live in `src/lib/constants/tutorial.ts` and `tutorial-style.ts`; change them there, then `render` without re-recording.

## Store listing images

`pnpm --filter @magic-vault/tutorials store-images [--store ios,android,chrome] [--skip-capture]` writes every image the three stores ask for to `packages/tutorials/out/store-images/<store>/`. It needs the same `sign-in` session and running app as a tutorial.

- **iOS:** framed screenshots at 1320x2868 (6.9 inch), 1206x2622 (6.3 inch) and 1284x2778 (6.5 inch), JPEG so there is no alpha channel, plus promo artwork following Apple's asset best practices (developer.apple.com/app-store/asset-best-practices): Universal 5244x2950 PNG, Header 3840x1646 PNG, Search Results 3840x2560 JPEG. They mirror the landing page hero (`render/components/promo-artwork.tsx`): the light canvas, a soft primary glow, faint concentric rings and the hero title "Every card, / right where it belongs." (second line in primary), centered in Apple's art safe area (`artSafeArea`, layout `promo`). Beside the headline sit two panels copied from the landing hero demo: "2 Camera" (a brand card in primary viewfinder corners with a scan line) and "3 Bins" (bin tiles with rules, counts and fill bars). Keep them as restrained as the site: only pieces the site already uses, no illustrations or made-up decoration. PNGs render without alpha. The app icon comes from the build, so none is generated.
- **Android:** framed phone screenshots at 1080x1920, the 1024x500 feature graphic and the 512x512 icon (from `packages/mobile/assets/icon.png`).
- **Chrome:** 1280x800 screenshots, the 440x280 small promo tile and the 1400x560 marquee tile. The 128px store icon ships inside the extension.

How it works: Playwright screenshots each entry of `STORE_SHOTS` (`src/lib/constants/store-images.ts`: key, headline, viewport, app path, stores), then Remotion renders each one into every size its stores need (`STORE_SCREENSHOT_SIZES`, `STORE_GRAPHICS`). Add, reorder or reword screenshots by editing `STORE_SHOTS`; the order there is the upload order. Headlines are English only and never name a game or a publisher.

Real screenshots win over captures: a PNG at `packages/tutorials/store-screens/<shot key>.png` replaces that shot's capture. Use this for:

- **Native app screenshots.** Phone shots are captured from mobile web, which has the app's layout but not its native controls. Before submitting to the App Store, drop in screenshots from a real device or simulator under the same keys (any phone resolution; they are scaled into the frame).
- **The Chrome extension.** `extension-listing-panel` and `extension-popup` have no app path because the panel only exists on the TCGplayer seller portal: capture them by hand (1920x1080 works best) and save them under those keys. Until then they are skipped with a note.
- **The scan screen.** `scan` has no app path either: headless Chromium shows a "card detection stopped working" notice over the camera, so use a real phone screenshot.

Captures wait for loading skeletons to clear. Each run deletes and rewrites the folders of the stores it renders, so numbering never mixes with an older run. Capturing against localhost shows the "Local environment" badge on desktop shots; point `TUTORIAL_BASE_URL` at the hosted app, seed the demo org there (seeder with production `DATABASE_URL`), set `TUTORIAL_ORG_ID` to that org and `sign-in` again for final images.

`--skip-capture` re-renders from the screens already in `out/store-images/.screens` after a headline or layout change. Layout lives in `src/render/components/store-image.tsx` and the `STORE_*_SHARE` constants. The style follows the most-liked Dribbble store sets (Revolut, Qonto, Spendesk): a solid brand-color background per slide, cycling through `STORE_SLIDE_THEMES` by position (purple with white and yellow, white with purple, yellow with purple; graphics use the purple one), a small uppercase eyebrow, a heavy left-aligned headline with `highlightedWords` in the theme accent, and a flat, untilted device that runs off the bottom edge at the same height on every slide. Keep it that sparse: no gradients, patterns or decorative shapes. Each size draws its store's real device (`device` in `STORE_SCREENSHOT_SIZES`, frames in `src/render/components/device-frames.tsx`, measurements in `store-devices.ts`): an iPhone with Dynamic Island for iOS, a punch-hole Android phone for Google Play, a Chrome window with the page URL (`browserUrl`, else `mault.xyz` plus `appPath`) for Chrome. Captured screens get a drawn status bar; screenshots in `store-screens/` are treated as real device captures that already have one. Each `STORE_SHOTS` entry needs `eyebrow` and `highlightedWords` (an exact substring of `headline`). Backgrounds follow position, so after adding, removing or reordering shots re-render and re-upload the whole set of a size.