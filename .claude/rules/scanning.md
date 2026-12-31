---
paths:
  - "packages/**/*scan*"
  - "packages/**/*scan*/**"
  - "packages/**/*bin-*"
  - "packages/**/bins/**"
  - "packages/**/*preset*"
  - "packages/**/*preset*/**"
  - "packages/**/*order-sort*"
  - "packages/**/*storage*"
  - "packages/**/*storage*/**"
  - "packages/**/*review*"
  - "packages/**/*unmatched*"
  - "packages/**/*pending-save*"
  - "packages/**/*card-settle*"
  - "packages/**/*sharpness*"
  - "packages/**/*phone-camera*"
  - "packages/**/*control-card*"
  - "packages/**/*evaluate-bin*"
---

# Scanning

Scan decisions live in `shared` (`runScanWorkflow`, `runScanDisposition`, scan plans, identify helpers), never only in a React hook or a separate Pi algorithm. Camera, inference, serial/GPIO, HTTP and UI effects stay in adapters; new host state goes through org-scoped session snapshots/events. Checklist: `CONTRIBUTING.md#shared-scanning-features-and-pi-host`.

Scan timing diagnostics are opt-in and org-scoped, retain at most 500 records in server memory until restart/cache clear, and must never change scan ordering or invalidate inventory caches. The Expo scan tab reports as source `browser` (store app versions and the server accept nothing else); the report UI is desktop web/Electron and Pi mobile web.

## Identification flow

- Web live scanning always works on a frame of at most `LIVE_SCAN_FRAME_MAX_EDGE` (1080p) even when `saveFullResolutionScanPhotos` opens the camera at 4K; only the saved photo is warped from a native-size copy of the same video frame (`drawFullResolutionVideoFrame`, contour scaled up).
- The settle delay (`captureSettleDelayMs`) is a minimum: web and the Pi host (`grabSettledCameraFrame` `minimumWaitMs`) keep checking stillness during it, then capture at the first still frame after it (web falls back to capturing `captureStillCardTimeoutMs` later, flag `captureStillCardTimeout`, default `DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS`; the Pi host ignores it and errors instead); phone-as-camera waits on the desktop first so store app versions need no change. Expo's sorter capture checks stillness only with flag `phoneSorterScanSpeedups` (shared `captureStillCardFrame`: first still frame after the settle delay, else the sharpest frame seen once `captureStillCardTimeoutMs` runs out); with it off it waits a fixed `DEFAULT_FIXED_CAPTURE_SETTLE_DELAY_MS`.
- A card only settles on a sharp enough frame: `createSharpnessBaseline` learns each camera's usual sharpness and the settle tracker refuses frames below `SHARPNESS_BASELINE_MIN_RATIO` of it (web, phone-as-camera, Pi host retakes up to `PI_SCAN_BLURRY_FRAME_RETAKES`); web's still-card timeout captures the sharpest frame it saw. Corner detections whose outline isn't card shaped (`isPlausibleCardOutline`) are rejected as `implausible_outline`.
- Hand scanning with flag `handScanCardTracking` (web, Expo; replaces `handScanRepeatTap`) decides what is a new card only in shared `createHandScanCardTracker`, which must keep observing while earlier cards are identified: same art at the same or a continuously followed pose is the same card; an emptied spot, a changed pose after an interruption or a copy seen elsewhere is a new one. A capture is the exact settled frame, queued (Expo only with `phoneVideoFrameCapture`). `expectsDifferentCard` captures (art changed, pose did not) that identify as the previous card are glare and are dropped. `cardFingerprint` compares both possible art areas, since whole-card similarity of different cards reaches 0.92.
- Scanning cards to check them off or trade them (picks, storage pick lists, storage verify, trades) detects cards by itself like the Scan tab, never by a shutter: Expo `useAutomaticCardScan` (on `useHandScanCapture`, shared with `useScanSession`), web `useAutoCardCapture` with `useCardScanQueue`. A queued card keeps the trade side it was scanned for (`captureContext`), and an unanswered copy choice holds back the next card. It always uses the card tracker, whatever `handScanCardTracking` says, because a nudged card read twice would count a second copy. A manual button shows only after a miss or when web detection can't run.
- Marking the last scan (flag `scanCardMarking`, desktop web `ScanMarkBar`, no sorter connected) goes through `markScannedCard`: a mark on a card still saving is held in memory and sent once the save succeeds, never written into the queued save. Its hotkeys use `HOTKEY_PRIORITY_FALLBACK` so a grid selection or open card wins.
- With both orientations on, search the last winning one first and skip the other only for a close match (`isConfidentOrientationMatch`). Web embeds the other orientation while the first request is in flight, so a second search never waits on its embedding.
- Early route (`runScanWorkflow` `routeEarly`, web, Pi host, and Expo with flag `phoneSorterScanSpeedups`, which first reads the frame for a control code because it otherwise checks codes only after a miss): an unsure image match may route before its text read when every close candidate plans the same bin. Never with removal, duplicate checks, the LED foil check, consensus, a prefetched host match or `pauseOnAmbiguousScans`. An early-routed scan is committed and flags `lowConfidenceMatch` if the final card belonged elsewhere. In `every-scan` OCR, a sure image match (`routesEarlyBeforeEveryScanText`) routes before its text read unless the read is needed for the printed language code.
- Second attempts (flag `scanSecondAttempt`, org settings `pauseOnUnidentifiedScans`/`pauseOnAmbiguousScans`, automatic sorters only, never removal): `runScanWorkflow` `secondAttempt` holds an unidentified or `lowConfidenceMatch` scan with the card still in module 1; Try again loops back to a fresh capture (never the prefetched frame), Sort anyway continues. The Pi takes the choice as the optional `resume` body (`PiScanResumeBody`), so old clients and old Pis resume as Sort anyway.
- Control cards are never saved and win over early routes. `scanner-control-code.ts` owns the versioned `mault-control:` payload: unknown keys reject, so a new field bumps `SCANNER_CONTROL_CODE_VERSION` and goes in `SCANNER_CONTROL_CODE_PARAM_MIN_VERSIONS`; cards encode the lowest version they need.
- Every adapter picks a control card's bin through `resolveControlCardBinNumber`: batch separators follow the last scanned card's bin, everything else goes to the catch-all.
- Phone-as-camera images never ride the stream: they're uploaded to `POST .../phone-camera/captures/:requestId` (held 30 s) and fetched once.

## Routing, bins and saves

- Web, mobile and Pi route through shared `resolveScanBin` (`scan-routing.ts`); corrected or hand-added cards use `resolveCorrectedScanBin`.
- Saves go through `PendingScanSavesProvider` over shared `PendingSaveQueue`, never directly; the queue stores every save before its first send. The Pi host keeps its own file-backed queue, persisted under the Mault state directory before API submission.
- Every surface saves only after the route reply confirms the card was routed (a failed route undoes its bin and pick-list bookkeeping). A connected sorter that isn't ready counts as a failed route unless hand-scanning. Web feeds on the route reply without waiting for the save (~2 s per card otherwise).
- Save transactions pass `SCAN_SAVE_TRANSACTION_SETTINGS` to `authQuery` (set in its first statement), so a locked save fails with a retryable 500. Every save round trip costs Neon latency: fold new reads into `loadScanSaveContext`. Scan images are uploaded before the transaction opens, never awaited inside it.
- A saved scan is patched into client caches (shared `cardsPageWithScannedCard`, only newest-first unfiltered first pages) and lists reconcile every `SCAN_SAVE_CARD_LISTS_REFRESH_MS`; bin counts keep their fast refresh because routing reads them. `collections_changed` with `onlyScanSaves` refreshes the collections list at most every `SCAN_SAVE_COLLECTIONS_REFRESH_MS`.
- Scan pile (flag `scanPile`, mobile web and Expo): one pile can mix games and languages. It files per game and language group through shared `fileScanPileGroups` (groups without a collection stay, a locked collection only holds back its own cards), and a scan keeps the game and language it was searched in (`MatchedScanDetails.pileScope`), never the one chosen when it finishes. Expo resolves pile photos from the current document directory on load, never from the stored absolute path: iOS moves the app container on updates.
- Re-sort presets (`is_resort_mode`) are applied by the server save (`lib/resort-scan.ts`); clients send ordinary saves. Re-sorting rewrites the card's guid, so it also rewrites that guid in open picks and pending or accepted trades. Only copies scanned before `bin_sets.resort_started_at` (stamped on activation and when re-sort is turned on) are moved; later scans insert. A later workflow pass also moves only copies scanned since its first pass's preset was stamped (`workflow_run_started_at`; entering the first pass always restamps it), so copies saved before the run stay put.
- A card is in its bin while `bin_emptied_at` and `location_id` are both null (a manual move to a location takes it out; removing it from a location stamps `bin_emptied_at`); `markBinsEmptied` stamps cards, so presets hold no fill state. Show a card's bin only through that rule (shared `binNumberWhileInBin`), and offer a move after a correction only when `canCorrectionChangeBin` allows it: never for chaos-sorted cards, whose bin follows scan order.
- Bin capacity is the smallest of physical size, `chaosBinSize`, `maxCards` and the claimed location's free slots (`scanBinCapacity`).
- Fill lists: each bin has a stored claim (`bins.claimed_storage_location_id`), reassigned only by `reclaimFillLocations`, never recomputed by bin order. New cards take the slot after the highest; when a card leaves a location (update or delete), the `close_storage_location_slot_gaps` trigger renumbers that location's slots within each batch, so batch-separator gaps stay. A move into the location a card is already in keeps its slot, and a restored removed card takes its old slot only while it is free, else one after the highest. `location_position` is 1-based: never add 1. With flag `storagePlanBins`, `bin_sets.fill_storage_location_bins` (location id to bin numbers) reserves a location for those bins: a bin fills its own locations in plan order first, then unassigned ones (`planFillClaims`). Bins sharing a location fill it together, so every capacity caller takes the cards in the other bins off its room first (`claimedLocationBesideOtherBins`), and emptying passes the collection to `reclaimFillLocations` so an emptied bin moves on when the others already hold the rest. A save without `binNumbersByLocationGuid` (store apps, bulk add and remove) keeps the stored assignments.
- Cards moved to a location get slots in scan order, never client order.
- Batch separators: the control card is never stored. The adapter marks its bin, and the next card routed there saves `starts_storage_batch` (shared `ScanRoutingContext.startsStorageBatch`). `assignBinToLocation` numbers the stack through shared `planBinStackSlots`, skipping to a new storage batch at that card.
- Bin capacity counts those skipped slots: bin counts return `storageBatchStarts` (stack indices from the oldest card) and every adapter passes saved plus pending starts to `scanBinCapacity`.
- Never put a collection's full card list in a stream payload.
- Every connected sorter is a station (tab) plus one idle standby. Background stations stay laid out (never `display: none`) so they keep sorting.

## Review and unmatched scans

- Any correct, confirm or review accept sets `is_reviewed` and clears `low_confidence_match`; `is_corrected` stays separate.
- Card recognition locations (admin App settings, flag `clientVisionWork`, `lib/vision-work.ts`): with `client`, desktop web/Electron auto-check sends embeddings and OCR readouts made from `/image/raw` photos, and `client` OCR reads scan text on the computer too: Electron local OCR first, else the browser (`browser-ocr.ts`, its own WASM worker, returns nothing until its models are loaded so scans never wait). The PaddleOCR pipeline lives in `shared` (`readOcrRegionsFromPixels` over an `OcrEngine`): the server engine resizes with sharp, the browser with `ocr-pixel-ops.ts` (Lanczos3, matching sharp). The server still computes whatever a client didn't send, and phones (mobile web, Expo) never send any.
- Swipe review (flag `swipeReview`, mobile web below `md` and Expo) is a layout of the review grid, never its own route or queue: with the flag on every review entry opens the grid screen, which starts in Swipe unless Grid was chosen (its own stored key), and a card left unfixed goes to the back (shared `orderReviewSwipeCards`).
- Match confidence display (admin App settings, flag `matchConfidenceSetting`, `platform_app_settings.shows_match_confidence`): off hides match percentages on web (`useShowsMatchConfidence`; Expo shows none). A new place that shows one checks it; low-confidence review marks, bin rules, filters and matching never depend on it.
- Unmatched scans become cards only through `lib/unmatched-promotion.ts`. Retry runs only on user-selected scans and saves matches with `low_confidence_match`.

## Presets

- The UI calls a `bin_sets` row a "preset", never a "set". Presets carry only their game's `guid`, `key` and `name`: read field definitions from the collection's game or `/games`.
- Alphabet sort passes come from shared `planAlphabetPasses`.
- Multi-stage presets are `preset_workflows` with ordered steps referencing ordinary presets; activating a preset directly deactivates the game's workflows.
- RI order presets (`is_order_sort_mode`, flag `orderSort`) store the imported TCGplayer RI on `bin_sets.order_sort`; each line's game comes from its set name in `tcgplayer_products` (unknown sets take the previous line's game). They are sort-only, match scans to lines by name, then number, then set name in shared `order-sort.ts`, and count a pass's progress only from bin contents scanned after `order_sort_step_started_at`, so every surface keeps bin contents through `tracksScanBinContents`.
- The `missingFromSet` rule field (flag `setCompletion`) is true when the collection being scanned into has no other copy of that `setCardKey`. It uses the collection copy counts, so those load when either `collectionCopyRules` or `setCompletion` is on.
- Collection copy counts load once per collection and then follow tracked scans, so web and Expo reload them on `collections_changed` for that collection (shared `changesCollectionCards`, never on scan saves alone) through `withFreshCounts`, which keeps only scans still saving. The Pi host reloads them with its context on start and resume.
- Bin contents (`tracksScanBinContents`) reload on the same events, so deleted cards stop counting; shared `SavedBinContentScans` keeps every local entry the server never confirmed saving as a card (sort-only scans, saves in flight). The Pi host reloads them on start and resume only.
