# API performance audit, 2026-12-17

Covers every server route and every web, Expo, Pi host and Chrome extension call to it, at commit `160110626`. No app code was changed.

**Evidence labels**

- **Measured**: run on real code or a scratch database.
- **Checked**: the code path was read twice, by a reviewer and again for this report.
- **Read**: one reviewer read the code path.
- **Suspected**: needs the named check first.

Trip, byte and frequency savings are estimates unless marked measured. Server paths are relative to `packages/server/src`.

## Where the time goes

| Measurement | Result |
|---|---|
| API reply with no database work, from this machine | p50 33 ms, p99 173 ms (200 samples) |
| Static file on the same host | p50 39 ms |
| One database round trip from the VPS (measured 2026-12-08) | about 31 ms |
| Smallest signed-in read | 3 round trips: BEGIN with setup, the query, COMMIT |

Node, nginx and Cloudflare add almost nothing to small replies. Speed comes from fewer round trips, fewer requests and less data read from Neon.

One `/public/version` request took 89.6 s. It did not recur in 200 further samples and is unexplained.

## A. Shared by every request

| # | Problem | Fix | Saves | Evidence |
|---|---|---|---|---|
| A1 | A one-statement read makes 3 round trips (`db/index.ts:143`). | Add a read helper that sends BEGIN, setup, query and COMMIT together. About 49 of roughly 199 read transactions look like one statement. | 109 ms to 32 ms per read, measured with simulated 31 ms latency and row-level security on | Measured |
| A2 | Every read waits for COMMIT before answering. | For reads, use `BEGIN READ ONLY` and release the connection after a background COMMIT. Reads that also write (settling reservations, creating a first device) keep the current helper. | 109 ms to 76 ms per read | Measured |
| A3 | The "not locked" answer is `null`, and the cache drops `null` (`lib/organization-membership-limit.ts:23`, `lib/keyed-cache.ts:27`). Members on plans limited to one organization, without a stored grant, run 2 extra queries on every request. | Cache an object such as `{ limit: null }`. | About 62 ms on every request for those users | Measured (10 loads for 10 requests). The flag is on for everyone in the dev database; production not checked. |
| A4 | Each connected sorter's 20 s heartbeat clears all of the organization's server caches and costs 3 trips (`routes/devices/lease.ts`). Lease release, `notifications/serial-event` and `collections/:guid/scan-lock` release also clear them. | Add `markRequestAsReadOnly`. Renew an existing lease in memory. Release the lease when a device is deleted. | 540 trips per hour per sorter, and makes the 30 s caches work while scanning | Checked |
| A5 | `pick_list_changed` clears every organization cache, up to once a second per bin. | Add it to `ORG_EVENTS_WITH_ONLY_CARD_DATA_CHANGES`. | Cache refills on the scan path | Checked |
| A6 | Card edits (review, tags, condition, foil, delete, move) clear every cache. | Use a card-only variant that also bumps the non-scan card generation and the filtered summary cache. | 30 to 125 ms on reads after each edit | Read |
| A7 | Role, then membership, are looked up one after the other once their 20 s window lapses (`middleware/auth.ts`). | Start both together. | About 31 ms on the first request after a pause | Checked |
| A8 | Cached values are read inside an otherwise empty transaction: unfiltered card summary, business settings, stats, `/v1/tcgplayer/*`, card share links. | Check the cache first, as `loadOrgPricingOpeningTransactionOnlyWhenUncached` does. | 2 trips each | Checked for the summary, Read for the rest |

A1 relies on the driver's custom query interface and must roll back when any statement in the batch fails.

## B. Requests that should not be sent

| # | Problem | Fix | Saves | Evidence |
|---|---|---|---|---|
| B1 | `/billing` refetches every 15 s while scanning, though the count is already raised locally. It also goes stale after 60 s (web) or 30 s (Expo), and every flag hook reads it. | Reconcile every few minutes, use a longer stale time, and refetch on plan, flag or member changes. | Up to 240 requests per hour per scanning tab | Checked |
| B2 | Ticking a card in a pick sends one PUT per order, then refetches every order (`use-order-pick-progress.ts`, `use-pick-walk.ts`). The server also announces both orders and reservations after every order write. | Trust the optimistic update and refetch only on failure. Announce reservations only when they changed. Add a bulk picked endpoint. | About 10 requests per tick on a 10-order batch, plus 7 trips per other open tab | Checked |
| B3 | While scanning into a buy, intake queries refetch every 5 s in every open tab, and `loadIntakeLotCardPrices` returns one row per card to add them up (`lib/intake.ts:366`). | Throttle scan-only events to 30 s. Group and count in SQL. | About 0.5 GB of Neon transfer per open tab for a 5,000-card buy | Checked |
| B4 | Every business action refetches all business data and all card lists, even when it failed (`use-business.ts`). | Name what each action changed. | 5 to 8 requests per action | Checked |
| B5 | The web refetches bin counts about once per scan (3 trips). | Return the bin's new count in the save reply. | 1 request per scan | Read |
| B6 | Expo refetches all presets on every pick list event, though the event carries the new list. The scanning web tab also refetches them after each pick list match. | Patch the cache from the event. | Up to 60 large requests a minute per phone | Checked |
| B7 | Desktop web loads business settings and open buys for organizations without Buy and sell. | Gate both on `businessTools`. | 2 requests per app load | Read |
| B8 | The sidebar loads every storage location, priced over every stored card, to show a few names. | Add a light recent-locations query. | One heavy query per load and per storage change | Checked |
| B9 | The user menu loads the whole organization profile to build one link. | Load it when the menu opens. | 4 to 10 trips per load | Checked |
| B10 | `/public/health` polls every 60 s on every desktop tab. | Poll only on the health page. | 60 requests per hour per tab | Read |
| B11 | Leaving and returning to the phone app sends about 10 to 16 requests. Android refreshes iOS widgets for nothing. | Gate on `HOME_WIDGETS_SUPPORTED` and skip just-fetched queries. | 3 to 4 per trip out of the app | Read |
| B12 | Opening a non-active collection closes and rebuilds the live stream, and events in the gap are lost. | Keep a collection watched for 30 to 60 s after leaving. | 2 stream setups per visit | Read |
| B13 | Expo refetches every loaded page of a long list after an edit. | Refetch only page 1. Consider `maxPages`. | About 10 requests per edit burst when 10 pages are loaded | Read |
| B14 | Tag, review, condition and foil changes refetch the collections list everywhere. | Mark events that do not change card counts. | Up to 12 a minute per client while reviewing | Read |
| B15 | The scanner loads unmatched cards twice, and the footer loads the full card summary for two numbers. | Share one query; use stored totals. | 2 requests per load | Read |
| B16 | Four calibration requests load on every page when a sorter is saved. | Bundle them, or load when a sorter connects. Calibration must load before a sorter moves. | 3 to 4 per load | Read |

## C. Scan path

About 25,000 scans a day. Image matching is already good: 0 trips when the card is cached.

| # | Problem | Fix | Saves | Evidence |
|---|---|---|---|---|
| C1 | The save reply and `card_added` event carry the scan photo and raw card data back (`collections/cards-add.ts:439`). | Reply with ids, bin and a slim card. Send an image URL in the event. Keep the reply shape for store apps. | 60 to 120 KB per scan, and again per viewer | Checked |
| C2 | Linked Pis upload each scan again for the gift reveal, which reads six fields. | Send those six fields. | 60 to 120 KB upload per scan | Checked |
| C3 | Heavily reprinted cards search the index twice, for 20 and then 200 results (`card/shared.ts:429`). | Search once for 200 and take the first 20. | 10 to 50 ms before routing, on those cards | Checked |
| C4 | Sort-only scans hold a transaction around cached and in-memory work. | Read the plan, take the lease, count the scan. Keep the check for a limit of 0. | 60 to 95 ms per sorted card | Checked |
| C5 | Unmatched saves run their reads one by one and refetch three lists without a throttle. | Fold the reads as matched saves do, and throttle. | 2 to 4 trips per save, up to 13 refetch trips per card | Read |
| C6 | Identify caches expire with a blocking miss, and a change in any game clears all games. | Serve stale while refreshing. Clear per game. | 31 to 60 ms per miss | Read |
| C7 | Text reads upload a photo even when the client sent its own readout. | Make the photo optional when the readout is accepted. | 100 to 200 KB per text read | Read |
| C8 | New cards in Buy and sell organizations are inserted, then updated with a price, touching about 22 indexes twice. | Price during the save. Needs care with reprice, audit and currency rules. | 2 to 4 background statements per 3 s | Read |
| C9 | Server text reading runs on the API's main thread. | Check the `[ocr-timing]` lines in the production logs first. If reads are slow, move OCR to a worker. | See the note below | Measured locally |

**Note on C9.** On this 16-thread machine one read took about 60 ms, and the longest freeze was 14 ms. The VPS has 4 slower cores, so expect worse, but this is not proven to be a problem. Capping threads made reads slower here (about 85 ms), so do not cap them without testing on the VPS.

## D. Heavy queries and large reads

| # | Problem | Fix | Saves | Evidence |
|---|---|---|---|---|
| D1 | The Chrome extension's listing load reads whole collections and filters in code (`lib/tcgplayer-listings.ts:175`). | Pass the listable ids: `loadAllCards(tx, collection, [...listable.keys()])`. | Tens of MB per popup for large collections | Checked |
| D2 | Public pages filter with `collection_id = ANY(...) OR location_id = ANY('{}')` and count with window functions (`lib/public-card-browse.ts:56`). | Emit only the side in use, with a plain limit and a separate count. | 18.7 ms to about 2.4 ms for a 25,750-card collection | Measured on synthetic data |
| D3 | Public facets recompute statistics that are already stored, about every 15 s per watcher. | Read stored stats for view links and cache for 15 to 60 s. Trade links must stay live. | 0.5 s or more of database time per call | Read |
| D4 | The picks list loads `lines` for every order to show one page (`business/orders.ts:250`). | Count and page in SQL. | About 10 MB per load at 1,000 orders | Checked |
| D5 | Marketplace price updates load full card data for every listed copy, for an alert that shows a count. | Count-only variant, and load details for the 50 shown. | 10 MB or more per miss for 2,000 to 3,000 listed cards | Checked |
| D6 | Order allocation compares every order line with every owned card (`lib/orders.ts:214`). | One pass with a hash join. Run EXPLAIN as role `authenticated` first. | Seconds on large orders | Suspected |
| D7 | Card position ranks the whole collection for each card opened. | Drop unused columns. Use the index for the default order. | Grows with collection size | Suspected, needs EXPLAIN |
| D8 | Card details read the same row in up to five statements, and 3 to 10 cards are prefetched at a time. | One joined statement. | 7 trips to 3 | Checked |
| D9 | The card grid downloads every alternative match to show a number, and reads prices separately. | Use `jsonb_array_length` and join prices. | 1 trip, 1 to 3 KB per card with alternatives | Read |
| D10 | Mana Pool sent prices update one price group at a time (`lib/marketplace-listings.ts:41`). | One UPDATE from a value list. | About 500 trips for a 500-listing upload | Checked |
| D11 | `recently-listed` and marketplace queries have no index on `marketplace_listings`. | Partial index on `(org_id)` where listings are not empty. | A full inventory scan per call | Read |
| D12 | Share pages wait for a price sort of all shared cards before the first byte. | Split the summary from the leading cards and serve stale for 5 to 10 minutes. | 150 to 350 ms on cold visits | Read |
| D13 | Public share pages load in 3 to 4 waves. | Prefetch info, facets and cards together, after adding in-flight sharing to the link cache. | 200 to 400 ms | Read |
| D14 | `/overview/widgets` runs about 7 independent statements in sequence. | Combine them. | About 125 ms | Read |
| D15 | Emptying all bins takes about 50 trips. | Batch claims and location updates. | About 0.5 s | Read |
| D16 | Session start loads game card-back embeddings it never uses (`routes/session-init.ts:43`). | List the needed columns. | Wasted transfer on every stream connection | Checked |
| D17 | Stripe prices block `/billing` when their 1 h cache lapses, and failures are not cached. | Serve stale, share the in-flight call, cache failures for a minute. | 200 to 400 ms hourly, far more in a Stripe outage | Checked |

## E. Cloudflare

`/api/public/games` and `/api/public/metrics` send one-day cache headers, but Cloudflare answers `DYNAMIC`, so every visitor reaches the VPS. Add both to the existing Cache Rule. `/api/public/pricing` and `/api/public/firmware-releases` send no cache header; add a short one first. Measured.

## F. Bugs found on the way

1. **Wrong prices in all-languages collections.** Shown prices are looked up in the collection's language (`lib/card-search/card-prices.ts:142`), while sorting and totals use each card's own language. A missing price can also trigger up to 6 extra queries. Checked.
2. **Events sent before COMMIT** in `business/pick-runs.ts` (446, 630, 784, 922) and `lib/reservation-pick-cleanup.ts:98`. Clients can refetch and cache the old data. Checked.
3. **Invalid SQL** at `auth/local.ts:198`: `status = active` has no quotes. Only reached with local sign-in plus Stripe billing. Checked.

## Suggested order

1. **Small and low risk:** A3, A4, A5, A7, B1, B6, B9, C2, C3, C4, D1, D10, D16, E, and the bugs in F.
2. **Largest gain across the board:** A2, then A1, with tests for rollback and row-level security.
3. **Heavy users:** B2, B3, B4, B8, C1, C5, D2 to D5, D8, D9, D11.
4. **After an EXPLAIN or a look at production logs:** C9, D6, D7.
5. **The rest** as those areas are next touched.

## Already well built

Vector identify, the matched scan save, stored snapshots, the leaderboard, announcements, games, machine status, the Pi relay, API usage metering, auth token caching on both clients, and CSV import batching. No changes suggested.

## Not covered

Production `pg_stat_statements`, real response sizes, and a network capture of a page load. Trade offer and reservation creation, and rare admin and local sign-in routes, were read less closely.
