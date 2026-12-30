---
paths:
  - "packages/**/*match*"
  - "packages/**/*ocr*"
  - "packages/**/*ocr*/**"
  - "packages/**/*printing-mark*"
  - "packages/**/*printing-mark*/**"
  - "packages/**/*identify*"
  - "packages/**/*onnx*"
  - "packages/**/*milo*"
  - "packages/**/*vision*"
  - "packages/**/*vision*/**"
  - "packages/**/*vectorize*"
  - "packages/**/*inference*"
  - "packages/**/*trigram*"
  - "packages/server/src/lib/models/**"
---

# Card matching and OCR

## Card matching

- Matching is in-memory (`lib/card-match-index.ts`, brute-force cosine per game and lang, never SQL). `cardDistanceSql` only scores an explicit id list; a new SQL nearest-neighbour query needs its own index and `hnsw.iterative_scan`.
- Segments hold int8 embeddings and interned text: read rows via `cardIdOfRow`/`nameOfRow`/`setCodeOfRow`/`collectorNumberOfRow`.
- Identify's nearest-face search runs in `worker_threads` (`lib/card-match-search-pool.ts`, `CARD_MATCH_SEARCH_WORKERS`, 0 keeps it on the main thread). The arrays in `CARD_MATCH_ARRAYS_SHARED_WITH_WORKERS` must stay `SharedArrayBuffer`-backed or the search falls back to the main thread; `card-match-worker.ts` is its own tsup entry and imports only `card-match-nearest.ts`.
- Loading uses `backgroundLoadDb` (own pool, intentional RLS bypass). A 60 s signature check reloads changed games once their signature has been stable for `CARD_MATCH_INDEX_RELOAD_QUIET_MS` (at most `CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS` late), since runner-side syncs and printing-mark batches change it every minute and each reload pulls the whole segment; `refreshStoredData` sets `updated_at` so other processes notice.
- Snapshots (`lib/card-match-snapshots.ts`): bump `CARD_MATCH_SNAPSHOT_FORMAT_VERSION` when segment fields, quantization or interning change.
- Adapter match flags are stored on `cards` and refilled in the background when stale; sync never writes them, so every write to `data`, `set_code` or `card_id` must set `updated_at`.
- `collections.match_languages` (flag `collectionMatchLanguages`) narrows `match_all_languages` to exactly those languages (the collection's own `lang` is not added); empty means every language. Read it only through shared `collectionMatchLanguages`, and pass `matchLanguages` along wherever a `CollectionMatchScope` is built, or that path searches every language again.
- Regular printings beat promos and list reprints of the same art (`rarePrintingSql`, `regular-printing-preference.ts`, catalog art within `REGULAR_PRINTING_MAX_ART_DISTANCE` of the leader): a same-art promo never wins on image alone, a promo with its own art does. A confident printing mark or explicit preferred set still wins.
- The ambiguity check compares the leader with the nearest different card (`sameCardAsLeaderFlags`: the leader's name, or its set code and collector number in another language, is the same card). With no different card in the top results the search widens to `CARD_MATCH_WIDE_RUNNER_UP_SEARCH_LIMIT`, and every same-name printing within `PRINTING_MARK_MAX_LEADER_DISTANCE_GAP` of the leader joins the candidates. All-languages collections prefer a close same-card printing in the collection's language.
- Sort by game: identify routes take `matchGameKeys` and keep the game whose nearest face is closest (`closestGameResult`, so an ambiguous match in the collection's game beats a farther match elsewhere); a card from another game is only a sort-only scan, never saved.
- All-games collections (`collections.sorts_by_game`, flag `gameSortCollections`) have no game and use the org's game-less preset (seeded `skipSaving` with a catch-all): each bin holds one `scanGame equals` rule (shared `gameSortBinRules`/`gameSortBinGameKey`), `matchGameKeys` is `gameSortMatchGameKeys` of the bins, identify is game-only (`findGameOnlyMatch`: nearest face across only those games, no OCR, printing marks or ambiguity check), `/cards/by-text` answers 200 `success: false`, and `cards-add` refuses saves.
- Identify requests go through shared `requestIdentifyWithRetries`; a `ScanIdentifyRequestError` never triggers the server-vectorize fallback. Only network errors and 502 to 504 are retried, after a random delay. Image searches pass `IDENTIFY_IMAGE_REQUEST_TIMEOUTS_MS` (short first try, longer retries); text and upload requests keep the long timeout. `/by-vector` answers with a `Server-Timing` header and logs requests slower than `SLOW_IDENTIFY_REQUEST_LOG_MS`.
- An image match the text read can't replace or confirm is `lowConfidenceMatch` whenever it was unsure (`isUnsureImageMatch`): text off, busy, unreadable or disagreeing, and on the no-detection fallback.
- Any SQL comparing a scan to `cards` adds `matchingExclusionFilter(scope)`.

## OCR and printed marks

- `scanOcrMode`: `when-unsure` reads text only after an unsure image match; `every-scan` always.
- OCR replaces the image match only when unsure or OCR confirms the printing (`prefersTextMatch`), never on an unconfirmed name; thresholds `UNCONFIRMED_TEXT_MATCH_MAX_DISTANCE_GAP`, `OCR_MATCH_MAX_IMAGE_DISTANCE` (`OCR_CONFIRMED_MATCH_MAX_IMAGE_DISTANCE` once confirmed). Text confirmation needs `OCR_PRINTING_CONFIRM_MIN_NAME_SCORE` unless the adapter reads the collector line strictly, and a text pick at or past `DISTANCE_THRESHOLD` is flagged `lowConfidenceMatch`.
- Text and printed-number matching use the in-memory index; `lib/card-name-trigrams.ts` must stay score-identical to pg_trgm `similarity()`.
- Scan searches pass `refusesWhenSearchIsBusy` and get `CardMatchSearchBusyError` (503) past `CARD_MATCH_SEARCH_MAX_WAITING`, never an empty match, which would save the card as unmatched. Background searches wait.
- OCR runs one job at a time. Scan reads pass `refusesWhenOcrIsBusy` and get `OcrBusyError` past `OCR_QUEUE_MAX_WAITING_SCAN_JOBS`: `/cards/by-text` then answers 200 `success: false` (never 5xx, which clients retry) so the image match stands.
- The detector only finds upright text: vertical or diagonal print needs the region's `rotationDegrees` (how far the text is turned clockwise). Rotated regions are read at their fixed box, never anchored.
- Server OCR is PaddleOCR on onnxruntime-node (`lib/paddle-ocr.ts`). The v5 recognizer needs input height 48; the small v3 detector is deliberate (v5 server is ~9x slower on a Pi).
- Printing marks separate same-art printings (`PRINTING_REGIONS_BY_GAME_KEY`, adapter `printingMarkGroups`); clients sample them from the camera frame (`printingMarksPayload`), never the 448 px image. Changing an area, channel, grid or group key bumps `PRINTING_MARK_VERSION`. The List reprints print their original set's symbol, so `withOriginalSetSymbols` compares them with that printing's symbol, never their own blended `plst` group.

## Web inference and memory

- An onnxruntime-web WASM `RuntimeError` or failed worker start is permanent for the page; never retry. Desktop native recognition, desktop text reading and browser text reading timeouts pause through `createLocalVisionRecovery` (retry after `LOCAL_VISION_RETRY_AFTER_FAILURE_MS`, off for the page after `LOCAL_VISION_MAX_CONSECUTIVE_FAILURES`), with a warning toast from `DesktopFeatureSync`.
- Never use the Asyncify ORT build for WASM (iOS 26 Safari uses gigabytes compiling it, WebKit bug 304810); it's only for WebGPU models (`inference-webgpu.worker.ts`).
- Multithreading needs cross-origin isolation (COOP `same-origin` + COEP `credentialless`), so cross-origin iframes need `credentialless` and auth/checkout can't rely on popups. Threaded workers load ORT glue from its own file; the bundled copy hangs.
- The web and Expo detectors run at the default optimization level (web on WASM, `alwaysRunOnCpu`); the server keeps `disabled` (onnxruntime-node 1.21 crashed in `GatherSliceToSplitFusion`).
- Server ONNX sessions (detector, Milo, PaddleOCR) take `hostOnnxSessionOptions()`: on a Pi host a fixed intra-op thread count with spinning off, so models, card-match workers and the camera helper share four cores.
- ORT versions are exact pins (web 1.30.0, Expo iOS/Android 1.30.0, node 1.31.1 on server and desktop): change one deliberately and check embeddings still match across web, mobile and server.
- Mobile Safari reloads canvas-heavy tabs: reuse scratch canvases, free per-scan ones with `releaseCanvases`, warp on the CPU (`warpRgba`), never WebGL.
- Scan elapsed time is read through `useScanElapsedMs`, never the `useScannedCards()` context.
