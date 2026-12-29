---
paths:
  - "packages/**/*looking-for*"
  - "packages/**/*looking-for*/**"
  - "packages/**/*trade*"
  - "packages/**/*trade*/**"
  - "packages/**/*guest*"
  - "packages/**/*guest*/**"
---

# Looking for list and trades

## Looking for list

- One list per org (flag `lookingForList`, every plan) with no card limit: rows in `looking_for_cards` (`game_key`, `lang`, `card_id`, `position`, `most_wanted_rank` 1 to `LOOKING_FOR_MOST_WANTED_MAX`), all SQL in `lib/looking-for-list-store.ts`. `org_settings.looking_for_cards` is only what migration 0311 copied from; nothing reads it.
- Changes are small requests (`POST /looking-for-list/cards`, `/cards/removals`, `PUT /most-wanted`; owner/admin, 200 with an `errorCode`, never 403), never a whole list. `POST /looking-for-list/csv-import{,/preview}` (web `/app/looking-for/import`, Expo `looking-for-import`, both reading typed lists and CSVs through shared `parseLookingForImport`) matches rows with the collection importer's `resolveCollectionCsvRows`, one game per import, ignoring quantities. Removed cards are sent back with their `position`, `addedAt` and `mostWantedRank` for Undo. `GET`/`PUT /looking-for-list` stay for store apps and flag-off clients: they only see and replace the first `LOOKING_FOR_CARDS_MAX` cards (most wanted first) and never touch the rest.
- Flag `lookingForPage` adds the Library page (web `/app/looking-for`, Expo Library tab) and the public board (most wanted as large cards, the rest a searchable, paged list). `GET /looking-for/overview` answers `usesFullList: false` while it is off for the org (staff rollout alone shows nothing publicly), and clients then read the old `/looking-for` list.
- Guests read it only on trade links (`.../trade-offers/looking-for`) and shop catalogs (`/public/shop-catalog/looking-for`), never with prices. Cards are `TradeOfferCardOption`s, so a guest adds one straight to an offer; on web the offered cards live in `TradeOfferProvider`.
- Owner trade screens (web `TradeLookingForUpdate`, Expo the same) match received cards to the list by exact printing through `POST /looking-for-list/matches` and only ever remove them on the owner's press (with Undo), never automatically.

## Trades

- Catalog trade offers (flag `catalogTradeOffers`, checked for the catalog's org, `shop_catalogs.accepts_trade_offers`): the trade link routes are also mounted under `/public/shop-catalog`, offers save `link_kind` `catalog` with `shop_catalog_id`, wanted cards are validated through the catalog's `PublicCardBrowseScope` (`findPublicCardRowIds`) plus the usual hold filters, and kiosk catalogs never take offers.
- Offers only on trade links and catalogs. The guest is `X-Guest-Key` (stored hashed); wanted cards are snapshotted at send. Optional bearer via `optionalVerifiedUserId` (invalid means anonymous, never 401).
- A row made while signed in (`guest_user_id` set) belongs to that account, not the browser: public link lists and guest cancels go through `ownedByGuestSql`, so the guest key alone only reaches anonymous rows. The guest key still drives per-guest limits and blocks.
- Guest moderation (flag `guestModeration`, App Store guideline 1.2): owners report or block the sender of a link trade offer or reservation request (`lib/guest-moderation.ts`). Blocks live in `blocked_guests` (guest key hash or user id) and are enforced on every public offer or reservation create regardless of the flag (409, never 403). Reports snapshot the guest into platform table `content_reports` (plain `db`, no policies) because closed offers are hard-deleted; staff resolve them on the admin Reports page (web; Expo and mobile web with flag `mobileStaffTools`).
- Cross-org customer reads (`/trade-offers/outgoing`, `/card-reservations/mine`) use plain `db` filtered by the verified user id, guest-visible fields only, never prices.
- Declined offers alert signed-in senders in the bell (flag `tradeDeclineAlerts`, checked for the offer's org): `hasUnseenDecline` on the outgoing list until `trade_offers.decline_alert_seen_at` is set by opening the sent offer, dismissing it, or the sender declining a counter themselves.
- Scanning both sides of an in-person trade (flag `tradeScanning`): `POST /trade-offers/in-person/given-copies` returns one row per distinct kind of available copy (`lib/in-person-trade-given-copies.ts`, same hold filters as recording), and shared `chooseInPersonTradeGivenCopy` adds a copy without asking only when the exact printing has one kind; differing copies and other printings are always the owner's choice, since recording removes the copy. Scanned received cards send their catalog language as `lang` (all-languages collections), a missing one means the collection's. Expo keeps both sides in one store (`in-person-trade-draft.ts`) that the trade page and its scanner share.
- Offers end `accepted`/`declined` (no soft delete). Accepting removes wanted cards via `removeTradeOfferWantedCards` (immediately, or deferred to a pick list with `removeWantedCardsWhenPicked`). With flag `tradePicks` the deferred case creates an ordinary pick instead (`lib/trade-offer-picks.ts`, `trade_offers.fulfilment_order_id`, channel `trade`, line prices from the trade value), and completing it records `sold_through` `trade`; trades already holding `remaining_pick_scan_ids` keep the old pick list endpoints.
- Offers never hold cards, so several can want the same one (flag `tradeOfferConflicts`): pending offers carry `unavailableWantedScanIds` (gone or held; the counter's cards once countered), clients find competing offers through shared `trade-offer-conflicts.ts`, and `POST /trade-offers/decline-unavailable` rechecks each offer and never runs without the owner's press.
- Cash counts in `offeredValue` only while its currency still matches the price source.
- Counter offers (flag `tradeCounterOffers`; phones also need `mobileShopTools`, shared `canCreateTradeOfferCounters`; drafts and request building live in shared `trade-offer-counters.ts`): only pending offers from signed-in senders, one round. The counter lives in `trade_offers.counter_*` while `status` stays `pending` (old store apps keep working), and the owner accept route refuses a countered offer. The sender answers through `/trade-offers/outgoing/:guid/{accept,decline}-counter` (plain `db`, filtered by `guest_user_id`); accepting copies the counter terms over the offer and runs the pick or removal choice stored when countering, audited as the owner who countered.
- Owner review logic lives in shared `trade-offer-review.ts`; in-person trades in `lib/in-person-trades.ts` share `inPersonTradeBalance` between web and Expo.
- The Expo scan tab is the only QR reader (`useScannerQrWatcher`), active only while the camera is open and not mid-scan.
